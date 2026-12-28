export type Project = Readonly<{ id: string; name: string; createdAt: Date }>

export type CreateProject = Pick<Project, 'id' | 'name'>

export class ProjectConflict extends Error {
  override name = 'ProjectConflict'
}

export class ProjectNotFound extends Error {
  override name = 'ProjectNotFound'
}

export class InvalidProject extends Error {
  override name = 'InvalidProject'
}

export function newProject(input: CreateProject, createdAt: Date): Project {
  const name = input.name.trim()

  if (!name || name.length > 100) {
    throw new InvalidProject('Informe um nome de até 100 caracteres.')
  }

  return { id: input.id.toLowerCase(), name, createdAt }
}
