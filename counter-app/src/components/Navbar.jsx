import { Link, NavLink } from "react-router-dom";
import { useCart } from "../useCart";
import { useAuth } from "../useAuth";

function Navbar() {
	const { cart } = useCart();
	const { user, logout } = useAuth();

	return (
		<nav className="navbar navbar-expand-lg navbar-light bg-white sticky-top">
			<div className="container">
				<Link className="navbar-brand goodfood-brand" to="/">
					<span className="brand-mark" aria-hidden="true">G</span>
					GoodFood
				</Link>
				<button
					className="navbar-toggler"
					type="button"
					data-bs-toggle="collapse"
					data-bs-target="#main-navigation"
					aria-controls="main-navigation"
					aria-expanded="false"
					aria-label="Toggle navigation"
				>
					<span className="navbar-toggler-icon" />
				</button>
				<div className="collapse navbar-collapse" id="main-navigation">
					<ul className="navbar-nav ms-auto align-items-lg-center gap-lg-2">
						<li className="nav-item">
							<NavLink className="nav-link" to="/">Home</NavLink>
						</li>
						<li className="nav-item">
							<NavLink className="nav-link" to="/food/veg">Veg</NavLink>
						</li>
						<li className="nav-item">
							<NavLink className="nav-link" to="/food/non-veg">Non-Veg</NavLink>
						</li>
						<li className="nav-item">
							<NavLink className="nav-link" to="/cart" aria-label={`Cart, ${cart.itemCount} items`}>
								Cart <span className="cart-count">{cart.itemCount}</span>
							</NavLink>
						</li>
						{user ? (
							<>
								<li className="nav-item">
									<span className="nav-link signed-in-name">Hi, {user.firstName}</span>
								</li>
								<li className="nav-item">
									<button className="btn btn-outline-danger signup-nav-link" type="button" onClick={logout}>
										Log out
									</button>
								</li>
							</>
						) : (
							<>
								<li className="nav-item">
									<NavLink className="nav-link" to="/login">Login</NavLink>
								</li>
								<li className="nav-item">
									<NavLink className="btn btn-danger signup-nav-link" to="/signup">
										Sign up
									</NavLink>
								</li>
							</>
						)}
					</ul>
				</div>
			</div>
		</nav>
	);
}

export default Navbar;
