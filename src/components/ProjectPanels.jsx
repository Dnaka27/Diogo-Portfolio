import { useState } from 'react'
import { openDemo } from '../lib/project'
import ProjectFigure from './ProjectFigure'
import { ProjectBody, ProjectRef } from './ProjectInfo'

// Large screens: a folded sheet of three panels where the active one unfolds.
const ProjectPanels = ({ projects }) => {
  const [active, setActive] = useState(0)

  return (
    <div className='panels'>
      {projects.map((project, index) => {
        const open = index === active
        const hover = (event) => event.pointerType === 'mouse' && setActive(index)
        return (
          <article
            key={project.id}
            className={`panel${open ? ' panel-open' : ''}`}
            onPointerEnter={hover}
            onClick={open ? openDemo(project) : () => setActive(index)}
          >
            <div className='panel-figure'>
              <ProjectFigure name={project.figure} />
            </div>
            <div className='panel-text'>
              <ProjectRef project={project} index={index} />
              <h3>
                <button type='button' aria-expanded={open} onClick={() => setActive(index)}>
                  {project.title}
                </button>
              </h3>
              <div className='panel-body' inert={!open}>
                <ProjectBody project={project} />
              </div>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export default ProjectPanels
