DROP INDEX "files_quick_access_path_key";

CREATE UNIQUE INDEX "files_quick_access_path_key" ON "files_quick_access" (md5("path"));
