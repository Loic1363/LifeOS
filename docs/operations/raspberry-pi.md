# LifeOS on the Raspberry Pi

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../images/raspberry-pi-exploded-dark.webp">
    <img src="../images/raspberry-pi-exploded-light.webp" alt="Exploded view of the Raspberry Pi running LifeOS: case lid, NVMe SSD on its NVMe HAT, fan with heatsink, Raspberry Pi 5 board, microSD card and case base" width="720">
  </picture>
</p>

LifeOS runs at home on a single Raspberry Pi 5. This guide shows how to install it the first time, how to look after it day to day, and how to do both without disturbing anything else on the Pi.

You will rarely need it: from version 0.2.0 on, new versions are installed and undone from LifeOS itself, in Settings → Versions. The commands below are for the first installation, the one-time upgrade to 0.2.0, and the days when LifeOS cannot be reached.

**On this page:** [The Pi](#the-pi) · [What runs](#what-runs) · [First install](#first-install) · [Upgrade to 0.2.0, once](#upgrade-to-020-once) · [Every day](#every-day)

> **Placeholders.** Values in angle brackets are yours to fill in: `<pi-address>` is the address of the Pi on your network or VPN, `<user>` your account on the Pi, `<share>` the folder of the share under `/mnt/ssd`, `<owner>` the GitHub account that owns the repository, in lower case, and `<version>` the version to run, such as `0.1.0`.

Background: the choices behind this setup are recorded in [ADR-0032](../decisions/ADR-0032-production-release-and-deployment.md) and [ADR-0033](../decisions/ADR-0033-in-app-updates-and-rollback.md).

## The Pi

| Item | State |
| --- | --- |
| Hardware | Raspberry Pi 5 with its fan and heatsink; an NVMe HAT (PCIe to M.2) holding a 500 GB M.2 2280 NVMe SSD; the microSD card holds the system |
| System | Ubuntu 26.04 LTS, arm64 (aarch64), 8 GB of memory |
| Disks | System on the SD card, about 15 GB free; an NVMe SSD mounted at `/mnt/ssd` |
| The share | `/mnt/ssd/<share>` is a Samba share used by other things. LifeOS uses it as the root of Files and changes nothing else about it |
| LifeOS folder | `/mnt/ssd/lifeos`, reserved for LifeOS: database, backups, thumbnail cache, overrides, the stack definition and its environment file, the state of the updater |
| Docker | Docker 29 and Docker Compose 2.40 from the Ubuntu packages, held at their versions. Docker keeps its data on the SSD (a data-root setting of its daemon configuration), so images and containers do not use the SD card. Older containers of other uses exist, stopped, with their own networks |
| Port | 80 must be free: it becomes the port of LifeOS |

Rules for every command of this page:

- Nothing uses `apt`, and nothing changes a setting of the system or of Docker. Docker keeps its data where it is.
- Nothing touches the projects in your home folder, or the share beyond what Files does on request.
- Docker commands act on LifeOS only. Nothing on this page starts, stops, removes or prunes a container, an image, a volume or a network that does not belong to the project `lifeos-production` or to a LifeOS image named in full. The older containers and networks on the Pi stay exactly as they are. Never run `docker system prune`, `docker container prune`, `docker image prune`, `docker volume prune`, `docker network prune`, or a command that stops Docker itself.
- From version 0.2.0 on, the service `updater` is the only part of LifeOS with access to Docker. It acts on the project `lifeos-production` only, with a fixed list of commands, and never prunes.
- If `docker ps` answers "permission denied", your account is not in the `docker` group: put `sudo` before every `docker` command of this page instead of changing the group.

## What runs

| Service | Image | Role |
| --- | --- | --- |
| `proxy` | `ghcr.io/<owner>/lifeos-web:<version>` | nginx on port 80: the web app, and `/api` forwarded to the API with the address of the device |
| `api` | `ghcr.io/<owner>/lifeos-api:<version>` | The API, as the owner of the share; the share is mounted at `/files` |
| `postgres` | `postgres:18.6-trixie` | The database, on the SSD, published on no port |
| `migrate` | `ghcr.io/<owner>/lifeos-tools:<version>` | Runs once at each start: a backup if a migration is pending, then the migrations, then the instants step ("Instants in UTC"). The API starts only if it succeeds |
| `backup` | `ghcr.io/<owner>/lifeos-tools:<version>` | A backup every day at `BACKUP_TIME`, and one at start when the last is more than 24 hours old |
| `tools` | `ghcr.io/<owner>/lifeos-tools:<version>` | Runs a command on request: backups, restore, import, Files password |
| `updater` | `ghcr.io/<owner>/lifeos-updater:<version>` | From 0.2.0: installs a version, goes back to one, and reports the state of the services, on request of the API only. It holds the Docker socket, runs as the owner of the share with a read-only file system and no extra privilege, and publishes no port |

| Folder of `/mnt/ssd/lifeos` | Content |
| --- | --- |
| `postgres/` | The database files, owned by the database container |
| `backups/` | One folder per backup: `database.sql.gz`, `overrides.tar.gz` when there are overrides, `manifest.json` |
| `cache/` | The thumbnails of Files |
| `config/` | Your own `achievements.json` or `missions.json`, used instead of those of the image |
| `artwork/` | Your drawings, used instead of the empty folder of the image when it holds files |
| `.env.production` | The settings of the stack, written by you |
| `stack/current/` | From 0.2.0: the stack definition of the installed version (`compose.prod.yaml`, `stack.json`) and `version.env`, the installed version. Written by the updater |
| `stack/previous/` | The definition of the version before, used to go back by itself after a failure |
| `stack/host.env` | Two facts of the Pi found once by the upgrade script: the group of the Docker socket and the folder of your registry login |
| `updater/` | The operation in progress, the history of updates and rollbacks, and their logs |
| `updater-secret/` | The secret the API and the updater share, created by the upgrade script; never shown |
| `updates/` | The releases token and the update settings; read by the API only, outside the database and outside the backups |
| `compose.prod.yaml` | Version 0.1.0 only: the stack, until the upgrade moves it to `stack/current/` |

Container logs are kept at three files of 10 MB per service.

## First install

A first installation installs version 0.1.0 with the steps below (copy the files of step 3 at the tag `v0.1.0`, and write `0.1.0` in step 4), then the updater with "Upgrade to 0.2.0, once". Every later version is installed from Settings → Versions.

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
sudo mkdir -p /mnt/ssd/lifeos/postgres /mnt/ssd/lifeos/backups /mnt/ssd/lifeos/cache /mnt/ssd/lifeos/config /mnt/ssd/lifeos/artwork /mnt/ssd/lifeos/map
sudo chown "$(id -u):$(id -g)" /mnt/ssd/lifeos /mnt/ssd/lifeos/map
sudo chmod 750 /mnt/ssd/lifeos
sudo chown <uid>:<gid> /mnt/ssd/lifeos/backups /mnt/ssd/lifeos/cache /mnt/ssd/lifeos/config /mnt/ssd/lifeos/artwork
```

`postgres/` is left to the database container, which gives it to its own user at the first start. If the share does not belong to you, copy files into `backups/` with `sudo` in step 9. `map/` is yours and may stay empty: see "The map background".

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
| `YOUTUBE_API_KEY` | Optional, from the first version with the Videos view of Learning: the YouTube key you received, or nothing. See "The YouTube key" |
| `DAWARICH_URL`, `DAWARICH_API_KEY` | Optional, from the first version that reads road data: the address of Dawarich on the Pi and the key of your Dawarich account, or nothing. See "Dawarich" |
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

Every command below runs from `/mnt/ssd/lifeos` through this alias, which lasts until you close the terminal. This is the alias of version 0.1.0; from 0.2.0 on, use the one of "Every day":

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

## Upgrade to 0.2.0, once

Version 0.2.0 brings the updater. Installing it is the last installation typed on the Pi: one copy from the PC, one command on the Pi. LifeOS keeps running meanwhile, except for the minute or two of its restart.

1. On the PC, from the repository at the tag `v0.2.0`, copy the script next to the environment file of the Pi:
   ```
   scp infra/updater/install-updater.sh <user>@<pi-address>:/mnt/ssd/lifeos/
   ```
2. On the Pi, run it with the version to install:
   ```
   bash /mnt/ssd/lifeos/install-updater.sh 0.2.0
   ```

The script reads only `LIFEOS_REGISTRY`, `LIFEOS_DATA_DIR`, `LIFEOS_UID`, `LIFEOS_GID`, `LIFEOS_PROJECT` and `LIFEOS_VERSION` from `.env.production` and changes nothing in it. In order, it:

1. checks that Docker answers and that your registry login of step 6 is in `~/.docker/config.json` (and not in a credential store, which the updater could not read);
2. downloads `lifeos-updater:0.2.0`;
3. creates `stack/`, `updater/`, `updates/` and `updater-secret/` for the account of `LIFEOS_UID`, asking for your `sudo` password only if that account is not yours;
4. creates the secret shared by the API and the updater: 32 random bytes from `/dev/urandom`, written to `updater-secret/secret`, readable by that account only. You never type it, and LifeOS never shows it;
5. writes `stack/host.env` with the group of the Docker socket and the folder of your registry login;
6. moves `compose.prod.yaml` to `stack/current/`, with `version.env` saying `0.1.0`;
7. starts the updater once to install 0.2.0 the way every later version is installed: download, a backup of kind `pre-update`, the stack definition of 0.2.0, the start, the health check, and back to 0.1.0 by itself if 0.2.0 does not become healthy.

Its last line is the result: `Result: LifeOS 0.2.0 is installed and runs with its updater.` Running it again is harmless: once 0.2.0 runs, it only says so. Then:

1. Delete the script: `rm /mnt/ssd/lifeos/install-updater.sh`.
2. In LifeOS, Settings → Versions → Tokens: enter the releases token (`docs/operations/github-setup.md`, step 8) and the expiry date of the registry token.
3. Settings → System status should say "Everything is fine".

From now on the alias of "Every day" replaces the one of step 7.

### If the upgrade fails

The last line then says `Result: the upgrade to 0.2.0 failed; 0.1.0 is still running.`, and the lines above it say why: a download refused, the updater not starting, or a version that did not become healthy. Whatever failed, and at whatever point, the script first puts 0.1.0 back as it was:

- `compose.prod.yaml` is moved back to `/mnt/ssd/lifeos/`, unchanged, and `stack/current/`, `stack/previous/` and `stack/incoming/` are removed;
- an operation the updater left open is kept aside as `updater/interrupted-<time>.json`, so that it does not block a later run;
- if 0.1.0 does not run healthy on its own images any more, for example because the updater stopped while starting 0.2.0, the script starts it again, up to three times.

When the updater fails before it starts anything, the containers of 0.1.0 are not stopped and not recreated. To check that 0.1.0 runs, with the alias of step 7:

```
lifeos ps
curl -s http://localhost/api/health
```

`api` and `proxy` are "(healthy)" and the answer says `"version":"0.1.0"`. LifeOS works as before, and nothing else needs doing before you report the failure with the lines the script printed. Once the cause is fixed, run the same command again. The folders `stack/`, `updater/`, `updates/` and `updater-secret/` it created stay; they are reused.

If the last line says instead that 0.1.0 does not run normally, run `lifeos up -d` once, check again with the two commands above, and report both outputs.

## Every day

Updates, rollbacks and the state of each service are in Settings → Versions and Settings → System status; the commands below are for when LifeOS cannot be reached. Start each session with:

```
cd /mnt/ssd/lifeos
alias lifeos='docker compose -p lifeos-production --project-directory /mnt/ssd/lifeos -f stack/current/compose.prod.yaml --env-file .env.production --env-file stack/host.env --env-file stack/current/version.env'
```

Before the upgrade to 0.2.0, use the alias of step 7 instead.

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

A backup is taken every day at `BACKUP_TIME`, one at start when the last one is more than 24 hours old, and one before every migration. The daily backups are kept by the rule 7 daily, 4 weekly, 12 monthly: the newest of each of the last 7 days, 4 weeks and 12 months that have one. The 10 latest manual backups, the 10 latest backups taken before a migration, the 10 latest taken before an update and the 5 latest taken before a fresh start are kept apart, outside that rule. Settings → About warns when the last backup is more than 36 hours old. The files of the share are not backed up by LifeOS.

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

### Instants in UTC

From version 0.2.2 on, every database session of LifeOS runs in UTC, whatever `TZ` says; `TZ` still sets the time of the daily backup and the time zone shown in Settings → About. Up to 0.2.1 the sessions ran in Europe/Brussels and stored every instant one hour early in winter time, two in summer time.

The update to 0.2.2 corrects the stored instants once, by itself: after the backup of the update and the migration, before the API starts. `lifeos logs migrate` shows it, with one line per column that holds values. For example:

```
Instants: sessions that ask for no time zone run in Europe/Brussels on this database, so the instants stored through them are corrected once.
Instants: drink_time.drunk_at: 12 value(s) changed.
Instants: garmin_sleep.start_utc: 9 value(s) changed from the Garmin payload, 204 already exact, 0 without the payload field changed as read.
Instants: 3120 value(s) changed in one transaction. The default time zone of the database is now UTC, and 3 other session(s) of it were ended.
```

- Every time LifeOS shows stays what it was before the update, except the sleep and activity times of Garmin records imported from the PC, which become exact: they were shown one or two hours late since the move.
- Other values imported from the PC, drink times among them, keep the hour they have been shown late since the move. Enter a drink time again to set it right.
- The correction also gives the database `lifeos`, and no other, UTC as its default time zone, and ends the sessions of it that were open, so that the version being replaced cannot write an early instant meanwhile.
- At every later start the same service prints `Instants: already corrected on …; nothing to do.`
- When the correction has a doubt, it changes nothing and says why in one line starting with `The instants of this database were not corrected`. The API of 0.2.2 then refuses to start on that database, so the update fails and LifeOS goes back to 0.2.1 with its backup, as for any version that does not become healthy. Settings → Versions → History → Details shows the line among the logs of `migrate`. Report it.
- From 0.2.2 on, the API never starts on a database whose instants were not settled by `migrate`. If `lifeos logs api` repeats `The instants of this database are not settled`, run `lifeos up -d`, which runs `migrate` first, and read `lifeos logs migrate`. When the database cannot be reached at all, the API starts and reports it as down, as before.
- A backup taken before 0.2.2 can still be restored: it is corrected at the start that follows the restore, by the updater or by `lifeos up -d`, and `backup:restore` says so. A backup taken since carries the mark of the correction and is left alone.
- Going back to 0.2.1 restores the backup taken when leaving it, whose instants match that version. What was entered under 0.2.2 leaves LifeOS, as for any return over a migration.

### Fresh start

In LifeOS: Settings → General → "Fresh start", at the bottom, under "Danger zone". Choose what to reset, enter today's weight, then confirm with the word `RESET` and the Files password. The updater first takes a backup of kind `pre-reset`; nothing is deleted if that fails. LifeOS then deletes the chosen categories, counts the score and the streaks from today, and gives every day without a weight since the last recorded one an estimated weight. Restarted milestones count from the next day: experience, achievements and missions start again tomorrow, so nothing is granted for what today already holds. Garmin data, the library, calendars, gym routines, routines, goals, the weight history, the people named in outings and the settings are kept. "Routines history" deletes what was done, declined, postponed and missed; the routines themselves stay and count again from that day.

For 7 days the same section offers "Undo the reset", with the Files password. The updater stops LifeOS, restores the most recent `pre-reset` backup, starts LifeOS again and checks it. What was entered since the fresh start leaves LifeOS and stays in the backup the restore takes first. Settings → System status shows the last fresh start and until when it can be undone; the undo appears in the history of Settings → Versions.

If the restore fails, LifeOS is started again unchanged. If LifeOS does not become healthy after the restore, the operation ends as "Needs attention" and names the database kept aside, `lifeos_before_<date and time>`: follow "Restore a backup" from step 3.

After 7 days, or from the command line, a `pre-reset` backup is restored like any other, with "Restore a backup". A `pre-reset` backup taken under 0.2.1 and restored under 0.2.2, by the undo or by hand, is corrected at the start that follows ("Instants in UTC"); the 7 days still count from the reset.

### Overrides

Put `achievements.json` or `missions.json` in `/mnt/ssd/lifeos/config/`, or drawings in `/mnt/ssd/lifeos/artwork/` laid out as `docs/design/character-assets.md` describes, then `lifeos restart api`. `lifeos logs api` names each override in use. A faulty catalogue stops the API with a message naming the entry; remove or fix the file and restart.

### Install a new version

In LifeOS: Settings → Versions lists every published version with its notes; "Install" asks for the Files password, then shows each step until the new version runs, and goes back by itself if it does not become healthy. `docs/operations/releases.md`, "How a release reaches the Pi", describes what the updater does. Remove the images of old versions now and then (step "Disk space").

When LifeOS cannot be reached, the updater can do the same from the command line, with the alias of "Every day":

```
lifeos run --rm updater install <version>
```

It prints each step and the result, and records the operation in the history of Settings → Versions.

### Go back to an earlier version

In LifeOS: Settings → Versions → the older version → "Go back to …". When a version installed since migrated the database, LifeOS first names the backup it will restore and its date: what was entered since then leaves LifeOS, and stays in a backup taken just before the restore. The database the restore replaces is dropped once the older version is healthy, and kept if anything fails.

From the command line, the same command as above with the older version. When a backup must be restored, it stops and names it; run it again with `--restore <backup-name>` to confirm.

Version 0.1.0 has no updater, so it is not offered. Going back to it is possible from 0.2.0 only, which migrated nothing, while `stack/previous/version.env` says `0.1.0`. With the alias of "Every day":

```
lifeos stop updater
rm -rf stack/incoming
mv stack/current stack/incoming
mv stack/previous stack/current
docker compose -p lifeos-production --project-directory /mnt/ssd/lifeos -f stack/current/compose.prod.yaml --env-file .env.production --env-file stack/current/version.env up -d --remove-orphans
```

The last command also removes the container of the updater, which 0.1.0 does not know. Install 0.2.0 again later with "Upgrade to 0.2.0, once".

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

`docker info` names the folder where Docker keeps its data, on the SSD; its size includes the images and the stopped containers of other uses. Each LifeOS version adds several hundred megabytes of images. The updater refuses to install a version when less than 3 GB are free on this disk, and System status says so. Keep the running version and the one before, and remove older LifeOS images by their full name:

```
docker image rm ghcr.io/<owner>/lifeos-api:<old-version> ghcr.io/<owner>/lifeos-web:<old-version> ghcr.io/<owner>/lifeos-tools:<old-version> ghcr.io/<owner>/lifeos-updater:<old-version>
```

### The YouTube key

Learning → Videos asks YouTube for the title, the channel, the duration and the thumbnail of a pasted link. The setting `YOUTUBE_API_KEY` decides how much YouTube gives:

| `YOUTUBE_API_KEY` | What happens when a link is pasted |
| --- | --- |
| Holds a key that YouTube accepts | The preview shows the title, the channel, the thumbnail and the duration; "Add" is ready at once |
| Empty or absent | LifeOS keeps working. The title, the channel and the thumbnail come from YouTube's public endpoint, the preview says "No YouTube key is set" and asks you to type the duration before "Add" |
| Holds a key that YouTube refuses, or whose daily allowance is used up | The same as without a key, and the preview says which of the two it is |

Whatever the key, when YouTube cannot be reached at all the preview says so and asks for the title, the channel and the duration, so a video can always be added.

To set, change or remove the key, with the alias of "Every day":

```
nano .env.production
lifeos up -d
```

In the file, write the line `YOUTUBE_API_KEY=<the key>` with nothing around the key, or leave it empty after the `=` to stop using it. `lifeos up -d` recreates the API with the new setting and leaves the other services as they are; `lifeos restart api` would keep the old setting. Then check:

```
lifeos logs --tail 50 api | grep -i youtube
```

Without a key the API writes "YOUTUBE_API_KEY is not set: the duration of a video is typed by hand" at each start; with a key the line is absent. Then paste a link in Learning → Videos: with a working key, the duration is shown without being asked.

The setting is read by the versions that have the Videos view; an earlier version ignores the line. A line already written when such a version is installed from Settings → Versions is used at once, with no command. A key with a space in it, or longer than 120 characters, stops the API at its start with a message that names `YOUTUBE_API_KEY` and never shows the key: correct the line and run `lifeos up -d` again.

The key is written in `.env.production` only, which you alone can read. The API sends it to YouTube in a request header, never in an address; it is never sent to the browser and never written to the logs, where a failed call is recorded as the service and the reason only.

### Dawarich

ADR-0040. LifeOS reads your road data (time on the road, distances, the day's track, stops at named places, cities) from Dawarich 1.23.0, which runs on the same Pi in its own containers. LifeOS only reads: it never writes to Dawarich, and it keeps what it reads in memory for a few minutes at most, never in its database or its backups.

| Setting | Value |
| --- | --- |
| `DAWARICH_URL` | The address you open Dawarich at on your network: the address of the Pi and the port Dawarich publishes, such as `http://<pi-address>:3000` (`DAWARICH_APP_PORT` in Dawarich's environment, 3000 by default). Add a path only if Dawarich is served under one. Never a user, a password, a `?` or a `#` |
| `DAWARICH_API_KEY` | The API key of your Dawarich account, shown in Dawarich under Account |

With either setting empty, LifeOS keeps working and says that road data is not set up.

#### How the API reaches Dawarich

The `api` container connects to the port Dawarich publishes on the Pi, through the address of the Pi, exactly as your browser does. The two stacks share nothing: no Docker network is joined, and nothing of Dawarich's containers changes. Two things on the Dawarich side must allow it:

1. **The address must be among Dawarich's hosts.** Dawarich refuses with `403` a request whose host name is not listed in its `APPLICATION_HOSTS` setting (its compose file lists only `localhost,::1,127.0.0.1`), on every path except `/api/v1/health`. If you already open Dawarich in your browser at the address of `DAWARICH_URL`, it is listed. Otherwise add the host name of `DAWARICH_URL` to `APPLICATION_HOSTS` in Dawarich's own environment, separated by a comma, and recreate Dawarich's app container from Dawarich's own folder.
2. **The port must be published on the address of the Pi.** Dawarich's compose file publishes `"${DAWARICH_APP_PORT:-3000}:3000"`, on every address of the Pi, which works. A port published on `127.0.0.1` only (`127.0.0.1:3000:3000`) answers the Pi itself and no container: publish it on the address of the Pi or on every address instead.

These two commands only read. The first shows how the port is published: `0.0.0.0:3000->3000/tcp` works, `127.0.0.1:3000->3000/tcp` does not. The second must print `200`:

```
docker ps --format '{{.Names}} {{.Ports}}' | grep -i dawarich
curl -s -o /dev/null -w '%{http_code}\n' http://<pi-address>:3000/api/v1/health
```

The health path is the one Dawarich never refuses for its host, so a `200` there does not prove point 1: the check below does.

#### Set, change or remove the settings

With the alias of "Every day":

```
nano .env.production
lifeos up -d
```

Write the two lines `DAWARICH_URL=<address>` and `DAWARICH_API_KEY=<key>`, with nothing around the values, or leave them empty after the `=` to stop reading Dawarich. `lifeos up -d` recreates the API with the new settings; `lifeos restart api` would keep the old ones. Then check:

```
lifeos logs --tail 50 api | grep RoadData
curl -s http://localhost/api/road/day/$(date +%F) | head -c 200; echo
```

Without the settings the API writes `DAWARICH_URL and DAWARICH_API_KEY are not set: road data is not shown` (or names the one missing) at each start; with both, the line is absent. The answer starts with its `state`:

| `state` | Meaning and what to do |
| --- | --- |
| `ready` | Dawarich answered, and something was recorded that day |
| `empty` | Dawarich answered, and nothing was recorded that day |
| `not_configured` | One of the two settings is empty |
| `unavailable`, `"reason":"key_refused"` | Dawarich refused the key (`401`): copy it again from Account |
| `unavailable`, `"reason":"refused"` | Dawarich refused the request (`403`), almost always because the host name is not in `APPLICATION_HOSTS` (point 1) |
| `unavailable`, `"reason":"unreachable"` | Nothing answers at `DAWARICH_URL`: check the address, that Dawarich runs, and how its port is published (point 2) |
| `unavailable`, `"reason":"timed_out"` | Dawarich did not answer within 8 seconds |
| `unavailable`, `"reason":"server_error"` or `"unexpected_response"` | Dawarich failed, or answered something LifeOS cannot read: look at Dawarich's logs and at `lifeos logs api` |

When a call to Dawarich fails, the API writes one warning naming the call and the reason, such as `Dawarich tracks: answered 401`. The key, the address, coordinates, places and cities are never written to the logs, never sent to the browser and never put in an answer; the key travels to Dawarich in a request header only. A key with a space in it or longer than 120 characters, or an address that is not `http` or `https` or carries a user, a password, a query or a fragment, stops the API at its start with a message that names the setting and never shows its value: correct the line and run `lifeos up -d` again.

#### Recommended in Dawarich

- **Split tracks at midnight**, in Dawarich's settings (off by default). LifeOS works either way: a drive that crosses midnight is shared between the two days in proportion to its time.
- **`TIME_ZONE=Europe/Brussels`** in Dawarich's environment (its compose file sets `Europe/London` by default), and the same time zone in your Dawarich settings. LifeOS counts its days from midnight to midnight in Europe/Brussels, and takes the months before the current one from Dawarich's monthly statistics, which Dawarich counts in its own time zone. LifeOS works with any time zone; the two agree exactly once both are Europe/Brussels.

#### Where the figures come from

| Figure | Source |
| --- | --- |
| Distance and time on the road of a day, of each day of the week, of the month | The distance and duration of Dawarich's tracks, added up by LifeOS; a track across midnight is shared by time |
| Distance of the year | Dawarich's statistics for the months before the current one (whole kilometres, which Dawarich recalculates every hour), plus the current month as LifeOS counts it, so that the day, the week, the month and the year agree. A past year comes from Dawarich's statistics alone |
| The day's track | The points Dawarich returns, at most 600 per day once simplified, to five decimals. A line that stops short of a stop is normal: you switch the GPS off on arrival |
| Stops | Dawarich's visits of the day, suggested and confirmed, with the name Dawarich shows; a visit without a place shows its location label, or no name |
| Cities | The cities Dawarich found for the day's points, in the order they were passed |

Dawarich's privacy zones hide points, track lines and visits only from a request that asks for it; LifeOS does not ask, so it shows your road data whole, as Dawarich's own statistics and exports keep it.

### The map background

ADR-0041. The map of "On the road" (Today, Atlas style) takes its background from one file on the Pi, `/mnt/ssd/lifeos/map/region.pmtiles`, which the API reads and never writes. Nothing else is needed, and nothing is asked of an outside service when you look at a map: LifeOS works offline, and nobody learns from the map where you drive. Without the file, LifeOS works all the same: the track is drawn on a plain background with "Map background not installed".

The file is cut out of the free world map of Protomaps, made from OpenStreetMap data, by the official tool `go-pmtiles`, run once in a container and removed after. Choose:

| Value | Meaning |
| --- | --- |
| `<build>` | A day of the list at https://maps.protomaps.com/builds/, as `YYYYMMDD`. The builds of the past week are kept |
| `<west>,<south>,<east>,<north>` | The rectangle to keep, in degrees. For example `166.0,-47.5,179.0,-34.0` is New Zealand |
| `<zoom>` | The finest zoom, 15 at most. `13` or `14` suits a day of drives; each step roughly doubles the file |

Take a wide rectangle, such as a whole country with a margin: a drive outside it has no background, and Protomaps sees, this one time, the rectangle you ask for. Keep the values to yourself: they belong neither in the repository nor in an issue.

Create the folder if it is missing, then see how large the file will be, without downloading it:

```
sudo mkdir -p /mnt/ssd/lifeos/map
sudo chown "$(id -u):$(id -g)" /mnt/ssd/lifeos/map
docker run --rm protomaps/go-pmtiles:v1.31.2 extract https://build.protomaps.com/<build>.pmtiles /tmp/region.pmtiles --bbox=<west>,<south>,<east>,<north> --maxzoom=<zoom> --dry-run
df -h /mnt/ssd
```

Then download it beside the current file, check it, and put it in place:

```
docker run --rm --user "$(id -u):$(id -g)" -v /mnt/ssd/lifeos/map:/map protomaps/go-pmtiles:v1.31.2 extract https://build.protomaps.com/<build>.pmtiles /map/incoming.pmtiles --bbox=<west>,<south>,<east>,<north> --maxzoom=<zoom>
docker run --rm -v /mnt/ssd/lifeos/map:/map:ro protomaps/go-pmtiles:v1.31.2 verify /map/incoming.pmtiles
chmod 644 /mnt/ssd/lifeos/map/incoming.pmtiles
mv /mnt/ssd/lifeos/map/incoming.pmtiles /mnt/ssd/lifeos/map/region.pmtiles
docker image rm protomaps/go-pmtiles:v1.31.2
```

LifeOS uses the new file at once: reload the page. Nothing needs a restart. Run the same commands again when you want a newer map; once or twice a year is plenty. To remove the background, delete `region.pmtiles`.

To check, on the Pi:

```
curl -s http://localhost/api/road/map; echo
```

`"state":"installed"` comes with the zooms and the bounds of your file; `"state":"missing"` means that the file is absent, elsewhere, or cannot be read. In the second case `lifeos logs api | grep "Map file"` gives the reason.

The folder is new: if you update from a version without it and did not create it, Docker creates it empty, owned by `root`, and LifeOS starts as usual. The two first commands above then give it to you. The file is in no backup: it can be downloaded again.

The address of a tile says which place is looked at. Neither the proxy nor the API writes it in its logs: the proxy has its access and error logs off for `/api/road/map` (`infra/images/nginx.conf`), and the API logs the state of the file only. Your browser keeps the tiles it showed in its own cache.

### The registry token

System status warns 30 days before the expiry date entered in Settings → Versions → Tokens. When the token has expired, an installation stops at its download with "the registry token on the server must be renewed", and nothing changes. Create a new one (`docs/operations/github-setup.md`, step 7), log in again as in step 6:

```
docker login ghcr.io -u <owner>
```

then enter its new expiry date in Settings → Versions. The updater reads the login from your `~/.docker/config.json` at each download, so nothing needs a restart.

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

The data stays in `/mnt/ssd/lifeos` until you delete the folder yourself, the releases token and the secret of the updater with it.
