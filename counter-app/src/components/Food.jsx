import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiRequest } from "../api";
import { useCart } from "../useCart";

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

function Food() {
  const { category = "all" } = useParams();
  const selectedCategory = category.toLowerCase().replaceAll("_", "-");
  const [menuState, setMenuState] = useState({
    category: "",
    items: [],
    loading: true,
    error: "",
  });
  const [notice, setNotice] = useState("");
  const { addItem } = useCart();
  const isCurrentMenuLoading = menuState.category !== selectedCategory || menuState.loading;
  const items = isCurrentMenuLoading ? [] : menuState.items;
  const error = isCurrentMenuLoading ? "" : menuState.error;
  const title = selectedCategory === "non-veg"
    ? "Non-vegetarian favorites"
    : selectedCategory === "veg"
      ? "Vegetarian favorites"
      : "GoodFood menu";

  useEffect(() => {
    let active = true;
    apiRequest(`/api/products?category=${encodeURIComponent(selectedCategory)}`)
      .then((products) => {
        if (active) {
          setMenuState({ category: selectedCategory, items: products, loading: false, error: "" });
        }
      })
      .catch((requestError) => {
        if (active) {
          setMenuState({ category: selectedCategory, items: [], loading: false, error: requestError.message });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedCategory]);

  async function handleAddItem(item) {
    setNotice("");
    try {
      await addItem(item.id);
      setNotice(`${item.name} added to your cart.`);
    } catch (requestError) {
      setNotice(requestError.message);
    }
  }

  return (
    <main className="container food-page">
      <div className="food-heading">
        <div>
          <p className="section-kicker">FRESH FROM OUR KITCHEN</p>
          <h1>{title}</h1>
          <p className="food-intro">Made to order with fresh ingredients and plenty of flavor.</p>
        </div>
        <div className="food-filters nav nav-pills" aria-label="Filter menu by type">
          <Link className={`nav-link ${selectedCategory === "all" ? "active" : ""}`} to="/food/all">All dishes</Link>
          <Link className={`nav-link ${selectedCategory === "veg" ? "active" : ""}`} to="/food/veg">Veg</Link>
          <Link className={`nav-link ${selectedCategory === "non-veg" ? "active" : ""}`} to="/food/non-veg">Non-Veg</Link>
        </div>
      </div>
      {notice && <p className="alert alert-success" role="status">{notice}</p>}
      {error && <p className="alert alert-danger" role="alert">{error}</p>}
      {isCurrentMenuLoading ? (
        <p role="status">Loading menu...</p>
      ) : items.length > 0 ? (
        <div className="row g-4 food-grid">
          {items.map((item) => (
            <div className="col-12 col-sm-6 col-lg-4" key={item.name}>
              <article className="card food-card h-100">
                <div className="food-image-wrap">
                  <img className="food-img card-img-top" src={item.imageUrl} alt={item.name} loading="lazy" />
                  <span className={`food-type ${item.category === "veg" ? "food-type-veg" : "food-type-nonveg"}`}>
                    {item.category === "veg" ? "VEG" : "NON-VEG"}
                  </span>
                </div>
                <div className="card-body d-flex flex-column">
                  <div className="food-card-title">
                    <h2>{item.name}</h2>
                    <strong>{inrFormatter.format(item.price)}</strong>
                  </div>
                  <p className="food-description">{item.description}</p>
                  <span className="food-tag">{item.tag}</span>
                  <button className="btn btn-outline-success mt-3" type="button" onClick={() => handleAddItem(item)}>
                    Add to cart
                  </button>
                </div>
              </article>
            </div>
          ))}
        </div>
      ) : (
        <p>No items are listed in this category yet.</p>
      )}
    </main>
  );
}

export default Food;