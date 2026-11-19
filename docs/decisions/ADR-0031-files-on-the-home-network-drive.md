# ADR-0031 — Files on the home network drive

## Status
Accepted.

## Context
The user keeps his files on a network share hosted by his Raspberry Pi and wants to browse and manage them from LifeOS, on his computer and later on his phone over a VPN. LifeOS has no login, and the share must not be reconfigured.

## Decision
The API reaches the share through the file system at a root path set in the environment; the operating system holds the share credentials, and LifeOS never stores them. Every path from the browser is relative to that root and refused if it leaves it. The Files section is locked by its own password, stored as a salted scrypt hash, which opens a session cookie valid until the browser closes and at most seven days; wrong passwords are slowed down. Deleting moves items to a trash folder on the share, from which they can be restored. Image thumbnails are generated and cached outside the share. The rest of LifeOS stays without login.

## Consequences
Files work the same on Windows today and on the Raspberry Pi later, by changing one path. Anyone on the network can still open LifeOS but not the files. A login for the whole application can later replace the Files lock without changing the file access.
