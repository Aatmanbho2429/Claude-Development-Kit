# Project dev kit

A small software team for Claude Code that works in any project and any language. Your main chat is the technical lead. It thinks, decides and assigns work to a few specialists, and follows the same careful process every time: understand, design, plan, build, check.

## Put it in a project
You need Node 18.17 or later. From a clone of this repo:

```
node install.js "D:\path\to\project"
```

Or without cloning, inside the project folder:

```
npx github:<your-account>/project-dev-kit
```

Add `--dry-run` to see what would happen. Then open Claude Code in the project folder, choose Opus with high or extra high effort, and run:

```
/setup-project
```

No Node? Copy everything in `kit/` into the project folder by hand, including the hidden `.claude` folder. Don't replace an existing `CLAUDE.md` or `.claude/settings.json`; merge them.

## The team
| Role | Model | Does |
|---|---|---|
| **Technical lead** (your chat) | the one you choose, best Opus | Talks with you, designs, plans, finds causes, writes costly code, accepts all work |
| `business-analyst` | Sonnet, high | Reads documents, drafts requirements and questions, writes guides and release notes |
| `fullstack-developer` | Sonnet, high | Screen design, then code from interface to database, tests, scripts |
| `qa-engineer` | Sonnet, high | Test cases, trying it as a user, checking screens against their design, checking old features |
| `devops-engineer` | Sonnet, high | Builds, pipelines, environments, release steps |
| `solution-architect` | Opus, extra high | Second opinion on large designs |
| `code-reviewer` | Opus, high | Large or costly changes, security |

The lead uses as few as the work needs: none for tiny edits, one for small tasks, two or three for medium work, and never more than two at the same time.

## Everyday use
| You want to | Type |
|---|---|
| Build or change something, from idea to checked code | `/new-work <what you want>` |
| Continue earlier work | `/new-work continue <name>` |
| Make a small, clear change | `/quick-task <what to change>` |
| Fix something broken | `/fix-bug <what goes wrong>` |
| Give one task to one role, also without coding | `/assign-task [role] <task>` |
| Get ready to go live | `/release-check` |
| Make sure a mistake doesn't come back | `/learn-lesson <what should change>` |

Examples for `/assign-task`:

```
/assign-task business-analyst compare these two client documents and list the contradictions: a.docx, b.xlsx
/assign-task qa-engineer write manual test cases for the login screen
/assign-task fullstack-developer suggest a simpler screen flow for creating an order
/assign-task devops-engineer find out why the build pipeline fails
```

`/new-work` runs these in order, and you can use each by itself: `/gather-requirements`, `/design-architecture`, `/plan-work`, `/implement-plan`, `/check-work`.

Bigger or riskier work stops for your approval of the requirement, the design and the plan.

## Save tokens
- Start one chat per piece of work. `/new-work continue <name>` picks it up again from its files.
- Don't switch models in the middle of a chat. The new model has to read the whole conversation again. The specialists have their own conversations, so they don't cause this.
- Don't use the `opusplan` model with this kit. It uses Opus only in plan mode, and these skills also think outside it.
- To change a role's model or effort, edit the `model` and `effort` lines in `kit/.claude/agents/`.

## What depends on the language
| Same everywhere (this kit) | Different per project (written by `/setup-project`) |
|---|---|
| Team, requirements, architecture, planning, testing approach, review, security, git habits | Build, test and lint commands |
| Where plans and resources are kept | Folder structure and layers |
| When Claude must ask first | Naming, error handling and test style found in the code |

## What is inside
```
kit/
  CLAUDE.md                 placeholder, replaced by /setup-project
  .claude/
    settings.json           plan folder, secret files blocked, push needs approval
    rules/kit/              short rules, loaded in every session
                            (database.md and ui.md only for matching files)
    agents/                 the six specialists
    skills/                 twelve skills with their guides and templates
install.js                  installs and updates
```

In a project, these are added as you work:

```
.claude/
  work/<date>-<name>/       requirement, design, screens, plan, test report, review
  resources/                files shared by several pieces of work
  project/                  architecture overview and decisions
  rules/project/            rules for this project only
  plans/                    plan mode files
```

## Update
Change the kit here, raise `version` in `package.json`, and run the installer again in each project. It updates files you haven't touched, removes kit files that were replaced, keeps files you changed and lists them, and never touches `rules/project/`, `project/` or `work/`.

## Change it to suit you
- **Rules:** edit `kit/.claude/rules/kit/`. Keep them short, because most load in every session.
- **A new role:** add one only when it does work no other role covers. Copy an agent file, then add it to `team.md` and to `assign-task`.
- **Team sharing:** commit the project's `.claude` folder. Leave out `.claude/work/` if requirement files may hold client information.
- **Limits:** the blocked files in `settings.json` prevent accidents. They are not a full security barrier, because a script can still open a file.
