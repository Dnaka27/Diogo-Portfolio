import { refLetter } from '../lib/project'
import StackChips from './StackChips'

export const ProjectRef = ({ project, index }) => (
  <p className='project-ref'>
    Fig. {refLetter(index)} · {project.category}
  </p>
)

export const ProjectBody = ({ project }) => (
  <div className='project-body'>
    <p className='project-tagline'>{project.tagline}</p>
    <div className='project-actions'>
      <a className='btn btn-primary' href={project.demoUrl} target='_blank' rel='noreferrer'>
        Live demo<span className='sr-only'> of {project.title}</span>
      </a>
      <a className='project-repo' href={project.repoUrl} target='_blank' rel='noreferrer'>
        Repository<span className='sr-only'> of {project.title}</span>
      </a>
    </div>
    <details className='project-specs'>
      <summary>
        Specs{' '}
        <span>
          {project.stack.length} technologies · {project.year}
        </span>
      </summary>
      <div className='project-specs-body'>
        <p>{project.summary}</p>
        <StackChips items={project.stack} label={`${project.title} technology stack`} />
      </div>
    </details>
  </div>
)
