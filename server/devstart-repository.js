// Data operations for a PostgreSQL pool connected to the DevStart Supabase project.
// The caller supplies the account ID and the pool.
export class DevStartRepository {
  constructor(pool) {
    this.pool = pool;
  }

  async createAccount(displayName, preferences = {}) {
    const { rows } = await this.pool.query(
      'insert into devstart.accounts (display_name, preferences) values ($1, $2) returning *',
      [displayName, JSON.stringify(preferences)],
    );
    return rows[0];
  }

  async createProject(accountId, { slug, title, description = '', entryFile = 'index.html' }) {
    const { rows } = await this.pool.query(
      `insert into devstart.projects (account_id, slug, title, description, entry_file)
       values ($1, $2, $3, $4, $5) returning *`,
      [accountId, slug, title, description, entryFile],
    );
    return rows[0];
  }

  async listProjects(accountId) {
    const { rows } = await this.pool.query(
      'select * from devstart.projects where account_id = $1 order by updated_at desc',
      [accountId],
    );
    return rows;
  }

  async saveDraft(accountId, projectId, files) {
    const { rows } = await this.pool.query(
      `insert into devstart.drafts (project_id, files)
       select id, $3::jsonb from devstart.projects where id = $2 and account_id = $1
       on conflict (project_id) do update set files = excluded.files, updated_at = now()
       returning *`,
      [accountId, projectId, JSON.stringify(files)],
    );
    if (!rows.length) throw new Error('Projet introuvable.');
    return rows[0];
  }

  async publishVersion(accountId, projectId, files, { entryFile = 'index.html', note = '' } = {}) {
    const connection = await this.pool.connect();
    try {
      await connection.query('begin');
      const project = await connection.query(
        'select current_version from devstart.projects where id = $2 and account_id = $1 for update',
        [accountId, projectId],
      );
      if (!project.rows.length) throw new Error('Projet introuvable.');
      const versionNumber = project.rows[0].current_version + 1;
      const version = await connection.query(
        `insert into devstart.versions (project_id, version_number, entry_file, note)
         values ($1, $2, $3, $4) returning *`,
        [projectId, versionNumber, entryFile, note],
      );
      const versionId = version.rows[0].id;
      const records = Object.entries(files).map(([path, file]) => ({
        path, mime_type: file.mime || 'application/octet-stream',
        encoding: file.text != null ? 'text' : 'base64',
        content: file.text ?? file.base64 ?? '', size_bytes: file.size || 0,
      }));
      await connection.query(
        `insert into devstart.version_files (version_id, path, mime_type, encoding, content, size_bytes)
         select $1, path, mime_type, encoding, content, size_bytes
         from jsonb_to_recordset($2::jsonb) as f(path text, mime_type text, encoding text, content text, size_bytes bigint)`,
        [versionId, JSON.stringify(records)],
      );
      await connection.query(
        `update devstart.projects set current_version = $2, entry_file = $3,
         status = 'online', updated_at = now() where id = $1`,
        [projectId, versionNumber, entryFile],
      );
      await connection.query(
        "insert into devstart.publication_events (project_id, version_id, event_type) values ($1, $2, 'published')",
        [projectId, versionId],
      );
      await connection.query('commit');
      return version.rows[0];
    } catch (error) {
      await connection.query('rollback');
      throw error;
    } finally {
      connection.release();
    }
  }

  async listVersions(accountId, projectId) {
    const { rows } = await this.pool.query(
      `select v.* from devstart.versions v join devstart.projects p on p.id = v.project_id
       where p.account_id = $1 and p.id = $2 order by v.version_number desc`,
      [accountId, projectId],
    );
    return rows;
  }

  async getVersionFiles(accountId, projectId, versionNumber) {
    const { rows } = await this.pool.query(
      `select f.* from devstart.version_files f
       join devstart.versions v on v.id = f.version_id
       join devstart.projects p on p.id = v.project_id
       where p.account_id = $1 and p.id = $2 and v.version_number = $3 order by f.path`,
      [accountId, projectId, versionNumber],
    );
    return Object.fromEntries(rows.map(file => [file.path, {
      path: file.path, mime: file.mime_type, size: Number(file.size_bytes),
      text: file.encoding === 'text' ? file.content : null,
      base64: file.encoding === 'base64' ? file.content : null,
    }]));
  }
}
