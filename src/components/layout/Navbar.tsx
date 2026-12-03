import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowUpRight, Menu, X } from 'lucide-react'
import { siteConfig } from '../../data/site'
import './Navbar.css'

const navLinks = [
  { label: 'Work', href: '/work', hash: '' },
  { label: 'About', href: '/', hash: 'about' },
  { label: 'Contact', href: '/', hash: 'contact' },
]

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    setMobileOpen(false)
  }, [location])

  useEffect(() => {
    if (mobileOpen) {
      document.body.classList.add('mobile-menu-open')
    } else {
      document.body.classList.remove('mobile-menu-open')
    }
    return () => document.body.classList.remove('mobile-menu-open')
  }, [mobileOpen])

  const handleNavClick = (e: React.MouseEvent, href: string, hash: string) => {
    e.preventDefault()
    setMobileOpen(false)

    if (!hash) {
      // No hash — just navigate
      navigate(href)
      return
    }

    if (location.pathname === '/') {
      // Already on home — just scroll
      const el = document.getElementById(hash)
      if (el) el.scrollIntoView({ behavior: 'smooth' })
    } else {
      // Navigate to home then scroll after
      navigate('/')
      setTimeout(() => {
        const el = document.getElementById(hash)
        if (el) el.scrollIntoView({ behavior: 'smooth' })
      }, 400)
    }
  }

  return (
    <>
      <motion.header
        className={`navbar ${scrolled ? 'navbar--scrolled' : ''}`}
        initial={{ y: -80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="navbar__inner">
          <Link to="/" className="navbar__logo">
            <img src="/logo.png" alt="Adityafaisal Portofolio" className="navbar__logo-img" />
          </Link>

          <nav className="navbar__links">
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.hash ? `/#${link.hash}` : link.href}
                className="navbar__link"
                onClick={(e) => handleNavClick(e, link.href, link.hash)}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="navbar__actions">
            <a
              href={siteConfig.resume}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary navbar__resume"
            >
              Resume <ArrowUpRight size={14} />
            </a>

            <button
              className="navbar__hamburger"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            className="navbar__mobile"
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          >
            <nav className="navbar__mobile-links">
              {navLinks.map((link, i) => (
                <motion.a
                  key={link.label}
                  href={link.hash ? `/#${link.hash}` : link.href}
                  className="navbar__mobile-link"
                  onClick={(e) => handleNavClick(e, link.href, link.hash)}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.07, duration: 0.3 }}
                >
                  {link.label}
                </motion.a>
              ))}
              <motion.a
                href={siteConfig.resume}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary navbar__mobile-resume"
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: navLinks.length * 0.07, duration: 0.3 }}
              >
                Resume <ArrowUpRight size={14} />
              </motion.a>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
