# PostgreSQL text encoding

The API requires UTF8 **server** encoding so articles, generated social copy,
comments, and author names can retain Unicode punctuation, translated text, and
emoji. Startup checks this before applying migrations.

`22P05: character ... in encoding UTF8 has no equivalent in encoding WIN1252`
means the database cannot store that character. For example, `e2 80 91` is the
nonbreaking hyphen U+2011, which can occur in generated social copy. Npgsql already
sends UTF8 text; changing its client encoding or replacing individual characters
does not repair the database's limited character set.

Check the connected database:

```sql
SELECT current_database(), current_setting('server_encoding'), current_setting('client_encoding');
```

For new standalone databases, create them explicitly with UTF8 using `template0`:

```sql
CREATE DATABASE "LogicCommandCenterDb" TEMPLATE template0 ENCODING 'UTF8';
```

Local Compose and CI database creation also specify UTF8. Compose init arguments
apply only to a new volume; they do not convert an existing database.

## Preserve an existing database

PostgreSQL requires a dump/restore to change server encoding. Use matching
PostgreSQL client tools and authenticate through a password prompt or pgpass;
keep credentials and dumps out of Git. Stop the API and other writers for the
whole operation. Retain the original database and dump until the replacement
has been verified.

The following example assumes a local `LogicCommandCenterDb` and sufficient
database-owner/admin privileges. Choose unused replacement and backup names.

```powershell
pg_dump --format=custom --encoding=UTF8 --file=database-backup.dump --dbname=LogicCommandCenterDb
createdb --template=template0 --encoding=UTF8 LogicCommandCenterDb_utf8
pg_restore --exit-on-error --single-transaction --dbname=LogicCommandCenterDb_utf8 database-backup.dump
```

Use a file argument rather than piping dump bytes through a shell. Preserve the
original database owner, locale, grants, and database/role settings when creating
the replacement. On Windows, UTF8 supports the original Windows locale. On other
systems, select a compatible UTF8 locale. Restore table ownership and grants
without `--no-owner` or `--no-privileges` unless intentionally changing them.

Before switching, compare all table row counts and check Unicode writes in a
transaction that is rolled back. Verify that `server_encoding` is UTF8. From a
separate maintenance database, after closing connections to both databases:

```sql
ALTER DATABASE "LogicCommandCenterDb" RENAME TO "LogicCommandCenterDb_win1252_backup";
ALTER DATABASE "LogicCommandCenterDb_utf8" RENAME TO "LogicCommandCenterDb";
```

Restart the API so its connection pool uses the replacement. The connection
string stays the same. Rollback, if needed before accepting new writes, consists
of closing connections and renaming the databases back; no database needs to be
dropped. Later rollback requires reconciling any writes made after the switch.

References: [PostgreSQL CREATE DATABASE](https://www.postgresql.org/docs/current/sql-createdatabase.html),
[pg_dump encoding](https://www.postgresql.org/docs/current/app-pgdump.html).
