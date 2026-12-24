import { useEffect, useRef, useSyncExternalStore } from 'react'
import { ScrollTrigger, revealSectionTitle, useEntrance } from '../lib/gsap'
import { refLetter } from '../lib/project'
import ProjectPanels from './ProjectPanels'
import ProjectPlates from './ProjectPlates'

const smallScreen = window.matchMedia('(max-width: 820px)')

const subscribe = (onChange) => {
  smallScreen.addEventListener('change', onChange)
  return () => smallScreen.removeEventListener('change', onChange)
}

const ProjectsSection = ({ projects }) => {
  const scope = useRef(null)
  const isSmall = useSyncExternalStore(subscribe, () => smallScreen.matches)
  const Layout = isSmall ? ProjectPlates : ProjectPanels

  useEntrance(scope, () => revealSectionTitle(scope.current))

  // The two layouts differ in height, which moves the triggers below.
  useEffect(() => ScrollTrigger.refresh(), [isSmall])

  return (
    <section ref={scope} id='projects' className='zone'>
      <div className='wrap section-pad'>
        <p className='crumb'>Figures A–{refLetter(projects.length - 1)}</p>
        <h2 className='section-title'>Selected projects</h2>
        <Layout projects={projects} />
      </div>
    </section>
  )
}

export default ProjectsSection
