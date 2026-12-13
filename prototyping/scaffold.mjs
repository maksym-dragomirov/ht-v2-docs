import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync } from "node:fs"
import { join } from "node:path"

const [slug, stage] = process.argv.slice(2)
const workspace = import.meta.dirname
const templates = join(workspace, "templates")
const projects = join(workspace, "projects")
const reserved = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/
if (!slug || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || reserved.test(slug) ||
    !["discovery", "design", "build"].includes(stage)) {
  throw new Error("Usage: node prototyping/scaffold.mjs <lowercase-slug> discovery|design|build")
}

// The agent checks written approvals. This helper only creates missing phase files.
const project = join(projects, slug)
if (!lstatSync(projects).isDirectory()) throw new Error("Expected a local projects folder")
if (stage === "discovery") mkdirSync(project)
if (!lstatSync(project).isDirectory()) throw new Error("Expected a local project folder")

const source = stage === "build" ? join(templates, "starter") : templates
const required = stage === "discovery" ? [] : ["prototype-brief.md", "PRODUCT.md"]
if (stage === "build") required.push("DESIGN.md")
for (const name of required) {
  if (!lstatSync(join(project, name), { throwIfNoEntry: false })?.isFile()) {
    throw new Error("Missing prior phase file: " + name)
  }
}

const items = {
  discovery: ["prototype-brief.md", "PRODUCT.md"],
  design: ["DESIGN.md"],
  build: ["index.html", "package.json", "package-lock.json", "components.json",
    "tsconfig.json", "vite.config.ts", "src"],
}[stage]

const existing = readdirSync(project).map(name => name.toLowerCase())
for (const item of items) {
  if (existing.includes(item.toLowerCase())) throw new Error("Already exists: " + item)
  if (!existsSync(join(source, item))) throw new Error("Missing template: " + item)
}
for (const item of items) {
  cpSync(join(source, item), join(project, item), { recursive: true, force: false, errorOnExist: true })
}
console.log(stage, project)
