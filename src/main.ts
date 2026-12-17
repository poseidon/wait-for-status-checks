import * as core from '@actions/core'
import * as github from '@actions/github'
import {poll} from './poll'
import {wait} from './wait'

async function run(): Promise<void> {
  try {
    // read inputs
    const token = core.getInput('token', {required: true})

    // github context
    const context = github.context

    // ignore self/current job check run
    const ignore = (core.getInput('ignore') || '')
      .split(',')
      .map(check => check.trim())
    ignore.push(context.job)

    const matchPattern = core.getInput('match_pattern') || undefined
    const ignorePattern = core.getInput('ignore_pattern') || undefined
    const waitUntilPresentPattern =
      core.getInput('wait_until_present_pattern') || undefined

    const delaySeconds = parseInt(core.getInput('delay') || '0')
    await wait(delaySeconds * 1000)

    await poll({
      client: github.getOctokit(token),
      owner: context.repo.owner,
      repo: context.repo.repo,
      ref: pickSHA(context),
      ignoreChecks: ignore,

      matchPattern,
      ignorePattern,
      waitUntilPresentPattern,

      // optional
      intervalSeconds: parseInt(core.getInput('interval') || '10'),
      timeoutSeconds: parseInt(core.getInput('timeout') || '3600')
    })

    core.setOutput('time', new Date().toTimeString())
  } catch (error) {
    if (error instanceof Error) core.setFailed(error.message)
  }
}

function pickSHA(context: typeof github.context): string {
  switch (context.eventName) {
    case 'pull_request':
    case 'pull_request_target':
      return context.payload.pull_request?.head.sha || context.sha
    case 'push':
      return context.payload.after || context.sha
    default:
      return context.sha
  }
}

run()
