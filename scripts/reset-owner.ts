// Prints a one-time link that lets the owner choose a new password, and switches off their two-step login.
//   on a server:  docker compose exec app node dist-server/reset-owner.js
//   locally:      npm run reset-owner

import { printOwnerRecoveryLink } from '../server/accounts/recovery'
import { db } from '../server/core/db'

printOwnerRecoveryLink()
db.close()
