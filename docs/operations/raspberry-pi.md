# LifeOS on the Raspberry Pi

ADR-0032. How to install LifeOS on the Raspberry Pi, run it every day, and keep the rest of the Pi as it is. Placeholders are written in angle brackets: `<pi-address>` is the address of the Pi on your network or VPN, `<user>` your account on the Pi, `<owner>` the GitHub account that owns the repository, in lower case, `<version>` the version to run, such as `0.1.0`.

## The Pi

| Item | State |
| --- | --- |
| System | Ubuntu 26.04 LTS, arm64 (aarch64), 8 GB of memory |
| Disks | System on the SD card, about 15 GB free; an NVMe SSD mounted at `/mnt/ssd` |
| The share | `/mnt/ssd/<share>` is a Samba share used by other things. LifeOS uses it as the root of Files and changes nothing else about it |
| LifeOS folder | `/mnt/ssd/lifeos`, reserved for LifeOS: database, backups, thumbnail cache, overrides, the compose file and its environment file |
| Docker | Docker 29 and Docker Compose 2.40 from the Ubuntu packages, held at their versions. Docker keeps its data on the SSD (a data-root setting of its daemon configuration), so images and containers do not use the SD card. Older containers of other uses exist, stopped, with their own networks |
| Port | 80 must be free: it becomes the port of LifeOS |

Rules for every command of this page:

- Nothing uses `apt`, and nothing changes a setting of the system or of Docker. Docker keeps its data where it is.
- Nothing touches the projects in your home folder, or the share beyond what Files does on request.
- Docker commands act on LifeOS only. Nothing on this page starts, stops, removes or prunes a container, an image, a volume or a network that does not belong to the project `lifeos-production` or to a LifeOS image named in full. The older containers and networks on the Pi stay exactly as they are. Never run `docker system prune`, `docker container prune`, `docker image prune`, `docker volume prune`, `docker network prune`, or a command that stops Docker itself.
- If `docker ps` answers "permission denied", your account is not in the `docker` group: put `sudo` before every `docker` command of this page instead of changing the group.

## What runs

| Service | Image | Role |
| --- | --- | --- |
| `proxy` | `ghcr.io/<owner>/lifeos-web:<version>` | nginx on port 80: the web app, and `/api` forwarded to the API with the address of the device |
| `api` | `ghcr.io/<owner>/lifeos-api:<version>` | The API, as the owner of the share; the share is mounted at `/files` |
| `postgres` | `postgres:18.6-trixie` | The database, on the SSD, published on no port |
| `migrate` | `ghcr.io/<owner>/lifeos-tools:<version>` | Runs once at each start: a backup if a migration is pending, then the migrations. The API starts only if it succeeds |
| `backup` | `ghcr.io/<owner>/lifeos-tools:<version>` | A backup every day at `BACKUP_TIME`, and one at start when the last is more than 24 hours old |
| `tools` | `ghcr.io/<owner>/lifeos-tools:<version>` | Runs a command on request: backups, restore, import, Files password |

| Folder of `/mnt/ssd/lifeos` | Content |
| --- | --- |
| `postgres/` | The database files, owned by the database container |
| `backups/` | One folder per backup: `database.sql.gz`, `overrides.tar.gz` when there are overrides, `manifest.json` |
| `cache/` | The thumbnails of Files |
| `config/` | Your own `achievements.json` or `missions.json`, used instead of those of the image |
| `artwork/` | Your drawings, used instead of the empty folder of the image when it holds files |
| `compose.prod.yaml`, `.env.production` | The stack and its settings |

Container logs are kept at three files of 10 MB per service.

## First install

### 1. Look before changing anything

These commands only read:

```
docker version
docker compose version
ss -ltn | grep -E ':80\b' || echo "port 80 is free"
df -h / /mnt/ssd
ls -ld /mnt/ssd/lifeos 2>/dev/null || echo "/mnt/ssd/lifeos does not exist yet"
stat -c '%U %u:%g' /mnt/ssd/<share>
find /mnt/ssd/<share> -maxdepth 2 -printf '%u:%g\n' | sort | uniq -c
```

The last two lines give the owner of the share and of what it holds, as a name and as `uid:gid` numbers. LifeOS reads and writes the share as that owner. If the share holds files of several owners, stop here and decide which account LifeOS acts as before going on.

### 2. Create the LifeOS folders

The folder itself is yours, since it holds the environment file; the data folders belong to the `uid:gid` of the share found in step 1, the account LifeOS acts as (usually yours too):

```
sudo mkdir -p /mnt/ssd/lifeos/postgres /mnt/ssd/lifeos/backups /mnt/ssd/lifeos/cache /mnt/ssd/lifeos/config /mnt/ssd/lifeos/artwork
sudo chown "$(id -u):$(id -g)" /mnt/ssd/lifeos
sudo chmod 750 /mnt/ssd/lifeos
sudo chown <uid>:<gid> /mnt/ssd/lifeos/backups /mnt/ssd/lifeos/cache /mnt/ssd/lifeos/config /mnt/ssd/lifeos/artwork
```

`postgres/` is left to the database container, which gives it to its own user at the first start. If the share does not belong to you, copy files into `backups/` with `sudo` in step 9.

### 3. Copy the stack to the Pi

From the repository on the PC, at the commit of the version you install:

```
scp infra/compose.prod.yaml infra/.env.production.example <user>@<pi-address>:/mnt/ssd/lifeos/
```

### 4. Write the environment file

On the Pi:

```
cd /mnt/ssd/lifeos
mv .env.production.example .env.production
chmod 600 .env.production
openssl rand -hex 24
nano .env.production
```

| Setting | Value |
| --- | --- |
| `LIFEOS_REGISTRY` | `ghcr.io/<owner>` |
| `LIFEOS_VERSION` | The version to run, such as `0.1.0`. Never `latest` |
| `LIFEOS_HTTP_PORT` | `80` |
| `LIFEOS_DATA_DIR` | `/mnt/ssd/lifeos` |
| `FILES_ROOT` | `/mnt/ssd/<share>` |
| `LIFEOS_UID`, `LIFEOS_GID` | The `uid` and `gid` of the share, from step 1 |
| `LIFEOS_NETWORK_SUBNET`, `LIFEOS_PROXY_ADDRESS` | Keep the values of the example unless step 5 finds them in use |
| `TZ` | `Europe/Brussels` |
| `BACKUP_TIME` | `03:30` |
| `POSTGRES_PASSWORD` | The 48 characters printed by `openssl rand -hex 24`: letters and digits only |
| `GARMIN_PERSONAL_API_KEY`, `GARMIN_PERSONAL_API_KEY_EXPIRES`, `GARMIN_SYNC_INTERVAL_MINUTES`, `OPEN_LIBRARY_CONTACT`, `DEEPL_API_KEY`, `MYMEMORY_CONTACT` | The values of the `.env` of your PC, typed by hand |
| `FILES_CACHE_MAX_MB` | `500` |

The file holds the database password and your keys: it stays on the Pi, readable by you only, and is never copied into the repository.

### 5. Check that the network range of LifeOS is free

LifeOS gives its containers a private network, `LIFEOS_NETWORK_SUBNET`, and the proxy a fixed address in it, `LIFEOS_PROXY_ADDRESS`: the API trusts the device address sent by that proxy and by nothing else. The range must not be one your network, your VPN or another Docker network already uses; the Pi has Docker networks of other uses, which the last command lists. These commands only read; they print the lines of the Pi's addresses, routes (the VPN's included, whatever its routing table) and Docker networks that fall in the range:

```
cd /mnt/ssd/lifeos
prefix=$(sed -n 's/^LIFEOS_NETWORK_SUBNET=\([0-9]*\.[0-9]*\.[0-9]*\)\..*/\1/p' .env.production)
echo "LifeOS range starts with $prefix."
ip -4 addr show | grep -F " $prefix."
ip -4 route show table all | grep -F "$prefix."
docker network inspect $(docker network ls -q) --format '{{.Name}} {{range .IPAM.Config}}{{.Subnet}} {{end}}' | grep -F "$prefix."
```

No output after the `echo` line means the range is free. If a line appears, choose another range: keep the first two numbers of the example, change the third to a number between 0 and 255 that the commands above do not print for it, and write the same three numbers in both settings, the subnet ending in `.0/24` and the proxy address in `.10`. Run the check again.

### 6. Log in to the registry

With the read-only token of `docs/operations/github-setup.md`, step 7:

```
docker login ghcr.io -u <owner>
```

Paste the token when asked for the password. Docker keeps it in your own account only (`~/.docker/config.json`).

### 7. Name the stack once per session

Every command below runs from `/mnt/ssd/lifeos` through this alias, which lasts until you close the terminal:

```
cd /mnt/ssd/lifeos
alias lifeos='docker compose -f compose.prod.yaml --env-file .env.production'
```

### 8. Pull the images

```
lifeos pull
```

### 9. Import the data of the PC

1. On the PC, stop entering data, then export the development database. It is read without being changed:
   ```
   npm run data:export
   ```
   It prints the name of the file it wrote in `exports/`, its size, and its number of tables and rows.
2. Copy it into the backups folder of the Pi:
   ```
   scp exports/<export-file>.sql.gz <user>@<pi-address>:/mnt/ssd/lifeos/backups/
   ```
3. On the Pi, start the database alone and import the file; type `lifeos` when asked:
   ```
   lifeos up -d postgres
   lifeos run --rm tools data:import /backups/<export-file>.sql.gz
   ```
   The import loads the file into a new database, checks that every table has the row count of the file, and only then puts it in place. It refuses a database that already holds data.
4. Delete the export from the Pi and from the PC once LifeOS runs (step 14):
   ```
   rm /mnt/ssd/lifeos/backups/<export-file>.sql.gz
   ```

From now on the Pi is the reference. The PC works on test data (`docs/operations/releases.md`, "The data after the move to the Raspberry Pi").

### 10. Start LifeOS

```
lifeos up -d
lifeos ps
```

`migrate` shows "Exited (0)", the four others "Up", `api` and `proxy` "(healthy)". If the export came from an older version, `lifeos logs migrate` shows a backup taken before the migrations, then the migrations.

### 11. Set the Files password

The first Files password is never accepted from a browser in production: it is set on the Pi. Type it twice:

```
lifeos run --rm tools files:reset-password
```

The same command replaces a forgotten password later; it also ends every Files session and clears the waiting times.

### 12. Check the address of each device

Files counts wrong passwords and waiting times per device, and only the server itself may set a first password: both rely on the API seeing the real address of each device through the proxy.

1. From two different devices on the local network, for example the PC and the phone on Wi-Fi, open `http://<pi-address>/files` and unlock Files with the password of step 11.
2. On each device, note its own address on the network: on Windows, `ipconfig` ("IPv4 Address" of the network adapter in use); on a phone, the details of the Wi-Fi network.
3. On the Pi, read the addresses the API saw:
   ```
   lifeos logs api | grep "Files unlocked from"
   ```

The two lines must show two different addresses, each the address of its device. If they show the same address, or an address that starts with the first three numbers of `LIFEOS_NETWORK_SUBNET` (the gateway of the LifeOS network), stop here and report it with the two lines: every device would count as one. Do not change any Docker setting to fix it.

A device on the VPN shows its VPN address. A wrong password is logged too ("Files refused a password from …"); the password itself is never logged.

### 13. Check the health

```
curl -s http://localhost/api/health
```

The answer is `{"status":"ok","version":"<version>","database":"up"}`.

### 14. Open LifeOS

From the PC, open `http://<pi-address>/`. Settings → About shows the version, its date and commit, the migration level, the time zone and the last backup; Files asks for the password of step 11.

## Every day

Start each session with step 7 (`cd` and `alias`).

| Task | Command |
| --- | --- |
| State of the services | `lifeos ps` |
| Logs of a service | `lifeos logs --tail 200 api` (or `proxy`, `backup`, `migrate`, `postgres`); add `-f` to follow |
| Restart the API and the proxy | `lifeos restart api proxy` |
| Restart everything | `lifeos restart` |
| Stop LifeOS | `lifeos down`: removes the LifeOS containers and their network only; the data stays in `/mnt/ssd/lifeos` |
| Start it again | `lifeos up -d` |
| Health | `curl -s http://localhost/api/health` |

After a restart of the Pi, LifeOS starts by itself with Docker.

### Backups

A backup is taken every day at `BACKUP_TIME`, one at start when the last one is more than 24 hours old, and one before every migration. The daily backups are kept by the rule 7 daily, 4 weekly, 12 monthly: the newest of each of the last 7 days, 4 weeks and 12 months that have one. The 10 latest manual backups and the 10 latest backups taken before a migration are kept apart, outside that rule. Settings → About warns when the last backup is more than 36 hours old. The files of the share are not backed up by LifeOS.

| Task | Command |
| --- | --- |
| Back up now | `lifeos run --rm tools backup:now` |
| List the backups | `lifeos run --rm tools backup:list` |
| Check that the latest backup restores (monthly) | `lifeos run --rm tools backup:verify` |
| Check another backup | `lifeos run --rm tools backup:verify <backup-name>` |

`backup:verify` restores into a separate database, `lifeos_verify_test`, compares the row count of every table with the backup, and removes that database when they match. When they do not, it says which tables differ and keeps `lifeos_verify_test` for inspection.

### Restore a backup

1. Stop what uses the database:
   ```
   lifeos stop proxy api backup
   ```
2. Restore, typing `lifeos` when asked:
   ```
   lifeos run --rm tools backup:restore <backup-name> --production
   ```
   It first takes a backup of the current database and stops if that fails. It then loads the backup into a new database, checks every row count, and swaps the names: the current database is kept as `lifeos_before_<date and time>`. The config and artwork overrides of the backup are put back too.
3. Start again and check Settings → About:
   ```
   lifeos up -d
   ```
4. Once satisfied, remove the database kept aside, with the name the restore printed:
   ```
   lifeos exec postgres psql -U lifeos -d postgres -c 'DROP DATABASE "lifeos_before_<date and time>";'
   ```

### Overrides

Put `achievements.json` or `missions.json` in `/mnt/ssd/lifeos/config/`, or drawings in `/mnt/ssd/lifeos/artwork/` laid out as `docs/design/character-assets.md` describes, then `lifeos restart api`. `lifeos logs api` names each override in use. A faulty catalogue stops the API with a message naming the entry; remove or fix the file and restart.

### Install a new version

1. Read the release on GitHub (Releases).
2. Change `LIFEOS_VERSION` in `.env.production`, then:
   ```
   lifeos pull
   lifeos up -d
   lifeos logs migrate
   ```
   When the new version has migrations, `migrate` takes a backup first, then applies them; if a migration fails, the API is not started and the logs say why.
3. Check Settings → About, then remove the images of the version before (step "Disk space").

To go back to the version before, set it again in `LIFEOS_VERSION` and run `lifeos up -d`. If the newer version had migrated the database, restore the backup taken before its migration first ("Restore a backup"): `backup:list` shows it with the kind `pre-migration`.

### Disk space

```
df -h / /mnt/ssd
sudo du -sh /mnt/ssd/lifeos/*
docker system df
docker_root=$(docker info --format '{{.DockerRootDir}}')
df -h "$docker_root"
sudo du -sh "$docker_root"
docker image ls 'ghcr.io/<owner>/lifeos-*'
```

`docker info` names the folder where Docker keeps its data, on the SSD; its size includes the images and the stopped containers of other uses. Each LifeOS version adds several hundred megabytes of images. Keep the running version and the one before, and remove older LifeOS images by their full name:

```
docker image rm ghcr.io/<owner>/lifeos-api:<old-version> ghcr.io/<owner>/lifeos-web:<old-version> ghcr.io/<owner>/lifeos-tools:<old-version>
```

### The registry token

When the token expires, `lifeos pull` fails with "unauthorized". Create a new one (`docs/operations/github-setup.md`, step 7) and run step 6 again.

### Remove LifeOS

```
lifeos down
docker image rm $(docker image ls -q 'ghcr.io/<owner>/lifeos-*')
docker logout ghcr.io
```

The image `postgres:18.6-trixie` can then be removed too, but only if no other container uses it; this command must print nothing first:

```
docker ps -a --filter ancestor=postgres:18.6-trixie --format '{{.Names}}'
docker image rm postgres:18.6-trixie
```

The data stays in `/mnt/ssd/lifeos` until you delete the folder yourself.
