/**
 * dsh-报告的表达与修正
 *
 * One system-prompt section, registered on the host service that is already
 * active. No tools, storage, network calls, or changes to other plugins.
 */

import { PLAIN_STATEMENT_GUIDANCE } from './lib/guidance.js'

export const name = 'dsh-report-expression-revision'
export const inject = ['systemPrompt']
export const GUIDANCE_SECTION = 'dsh-report-expression-revision:statement-guidance'
export const GUIDANCE_ORDER = 9810

/**
 * Register guidance for user-facing Chinese statements.
 * Cordis disposes the registration together with this plugin.
 *
 * @param {any} ctx
 */
export function apply(ctx) {
  ctx.systemPrompt.section({
    name: GUIDANCE_SECTION,
    order: GUIDANCE_ORDER,
    text: PLAIN_STATEMENT_GUIDANCE,
  })
}

export { PLAIN_STATEMENT_GUIDANCE }
