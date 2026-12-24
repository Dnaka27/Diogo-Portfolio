import { useRef } from 'react'
import { revealOnScroll, useEntrance } from '../lib/gsap'
import { openDemo, refLetter } from '../lib/project'
import ProjectFigure from './ProjectFigure'
import { ProjectBody, ProjectRef } from './ProjectInfo'

// Small screens: every project as its own plate, figure above the text.
const ProjectPlates = ({ projects }) => {
  const scope = useRef(null)
  useEntrance(scope, () => {
    scope.current.querySelectorAll('.plate').forEach((plate) => {
      revealOnScroll(plate, plate, { clearProps: 'transform,opacity' })
    })
  })

  return (
    <div ref={scope} className='plates'>
      {projects.map((project, index) => (
        <article key={project.id} className='plate' onClick={openDemo(project)}>
          <div className='plate-figure'>
            <ProjectFigure name={project.figure} />
          </div>
          <div className='plate-text'>
            <span className='plate-letter' aria-hidden='true'>
              {refLetter(index)}
            </span>
            <ProjectRef project={project} index={index} />
            <h3>{project.title}</h3>
            <ProjectBody project={project} />
          </div>
        </article>
      ))}
    </div>
  )
}

export default ProjectPlates
