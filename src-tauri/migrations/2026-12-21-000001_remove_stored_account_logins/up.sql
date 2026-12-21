-- Only the token is used after logging in. Overwrite the old values instead of leaving them in the file.
PRAGMA secure_delete = ON;
UPDATE accounts SET credentials = NULL WHERE credentials IS NOT NULL;
