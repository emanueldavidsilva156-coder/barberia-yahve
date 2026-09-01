import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import CartWidget from '../CartWidget/CartWidget'
import { categories } from '../../constants/categories'
import './NavBar.scss'

/** Barra de navegacion principal con acceso al catalogo, las categorias y el carrito. */
const NavBar = () => {
  const [isOpen, setIsOpen] = useState(false)

  const closeMenu = () => setIsOpen(false)

  const navLinkClass = ({ isActive }) =>
    `nav-link${isActive ? ' active' : ''}`

  return (
    <nav className="navbar navbar-expand-lg navbar-dark navbar-shop sticky-top">
      <div className="container">
        <Link className="navbar-brand fw-bold" to="/" onClick={closeMenu}>
          Barberia <span className="text-accent">Ema</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          aria-expanded={isOpen}
          aria-label="Abrir menu de navegacion"
          onClick={() => setIsOpen((prev) => !prev)}
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div className={`collapse navbar-collapse${isOpen ? ' show' : ''}`}>
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <NavLink className={navLinkClass} to="/" end onClick={closeMenu}>
                Catalogo
              </NavLink>
            </li>

            {categories.map(({ id, name }) => (
              <li className="nav-item" key={id}>
                <NavLink
                  className={navLinkClass}
                  to={`/category/${id}`}
                  onClick={closeMenu}
                >
                  {name}
                </NavLink>
              </li>
            ))}
          </ul>

          <div onClick={closeMenu}>
            <CartWidget />
          </div>
        </div>
      </div>
    </nav>
  )
}

export default NavBar
