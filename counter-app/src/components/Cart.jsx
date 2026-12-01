import { Link } from "react-router-dom";
import { useCart } from "../useCart";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function Cart() {
  const { cart, cartError, isCartLoading, updateQuantity, removeItem } = useCart();

  async function changeQuantity(productId, quantity) {
    try {
      await updateQuantity(productId, quantity);
    } catch {
      // The cart context retains the API error for display.
    }
  }

  async function deleteItem(productId) {
    try {
      await removeItem(productId);
    } catch {
      // The cart context retains the API error for display.
    }
  }

  return (
    <main className="container cart-page">
      <div className="cart-heading">
        <div>
          <p className="section-kicker">YOUR GOODFOOD ORDER</p>
          <h1>Your cart</h1>
        </div>
        <Link className="btn btn-outline-success" to="/food/all">Continue shopping</Link>
      </div>

      {cartError && <p className="alert alert-danger" role="alert">{cartError}</p>}
      {isCartLoading ? (
        <p role="status">Loading your cart...</p>
      ) : cart.items.length === 0 ? (
        <section className="cart-empty">
          <h2>Your cart is waiting for something good.</h2>
          <p>Pick a favorite from the menu to get started.</p>
          <Link className="btn btn-danger mt-3" to="/food/all">Browse menu</Link>
        </section>
      ) : (
        <div className="row g-4 align-items-start">
          <section className="col-lg-8" aria-label="Cart items">
            <div className="cart-items-list">
              {cart.items.map((item) => (
                <article className="cart-line-item" key={item.productId}>
                  <img src={item.imageUrl} alt={item.name} />
                  <div className="cart-line-copy">
                    <h2>{item.name}</h2>
                    <p>{inrFormatter.format(item.price)} each</p>
                    <div className="cart-item-actions">
                      <div className="quantity-control" aria-label={`Quantity for ${item.name}`}>
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          type="button"
                          aria-label={`Decrease ${item.name} quantity`}
                          disabled={item.quantity <= 1}
                          onClick={() => changeQuantity(item.productId, item.quantity - 1)}
                        >-</button>
                        <span>{item.quantity}</span>
                        <button
                          className="btn btn-sm btn-outline-secondary"
                          type="button"
                          aria-label={`Increase ${item.name} quantity`}
                          disabled={item.quantity >= 99}
                          onClick={() => changeQuantity(item.productId, item.quantity + 1)}
                        >+</button>
                      </div>
                      <button className="btn btn-link btn-sm text-danger p-0" type="button" onClick={() => deleteItem(item.productId)}>
                        Remove
                      </button>
                    </div>
                  </div>
                  <strong className="cart-line-total">{inrFormatter.format(item.lineTotal)}</strong>
                </article>
              ))}
            </div>
          </section>
          <aside className="col-lg-4">
            <section className="cart-summary">
              <h2>Order summary</h2>
              <div><span>Items ({cart.itemCount})</span><strong>{inrFormatter.format(cart.total)}</strong></div>
              <div><span>Delivery</span><strong>Calculated at checkout</strong></div>
              <hr />
              <div className="cart-total"><span>Subtotal</span><strong>{inrFormatter.format(cart.total)}</strong></div>
              <button className="btn btn-danger w-100 mt-4" type="button" disabled>
                Checkout coming soon
              </button>
            </section>
          </aside>
        </div>
      )}
    </main>
  );
}

export default Cart;