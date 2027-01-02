### Changed

- Turn off the Worker's `workers.dev` address, so production is reachable only at `magicagenda.app` (#868)

### Docs

- Correct the Worker cutover runbook to match the move on 2027-01-02. A deploy does not replace an existing DNS record on the hostname, as 1.20.48 said: it fails until the record is deleted. Pages can go on answering for a domain until it is removed from the project, and the Worker's domains are now in the dashboard's **Domains** tab. The canonical-host runbook now says that `www` points at a placeholder (#868)
