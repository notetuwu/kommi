import { Hono } from 'hono'
import type { AdminEnv } from '../core/http'
import { changelog } from './releases'

export const changelogApi = new Hono<AdminEnv>().get('/admin/changelog', async (c) => c.json(await changelog()))
