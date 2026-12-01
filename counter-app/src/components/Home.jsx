import Carousel from "react-bootstrap/Carousel";
import { Link } from "react-router-dom";

const slides = [
  {
    eyebrow: "GOOD FOOD, GOOD MOOD",
    title: "A little joy, served fresh.",
    description: "Find your new favorite, made to order and delivered to your door.",
    image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=1800&q=85",
    alt: "Freshly baked pizza topped with basil",
    action: "Explore the menu",
    to: "/food/veg",
  },
  {
    eyebrow: "FRESH FROM THE GRILL",
    title: "Big flavor. No fuss.",
    description: "From crisp greens to flame-grilled favorites, there is something for everyone.",
    image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=1800&q=85",
    alt: "A colorful selection of freshly grilled food",
    action: "See non-veg picks",
    to: "/food/non-veg",
  },
  {
    eyebrow: "MADE WITH THE GOOD STUFF",
    title: "Fresh picks for every day.",
    description: "Bright, satisfying vegetarian dishes made with ingredients you can feel good about.",
    image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=1800&q=85",
    alt: "Fresh salad with colorful seasonal vegetables",
    action: "Browse vegetarian",
    to: "/food/veg",
  },
];

const mealTypes = [
  {
    name: "Vegetarian",
    description: "Colorful, fresh, feel-good plates.",
    to: "/food/veg",
    image: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=900&q=85",
    alt: "Fresh vegetarian salad bowl",
    label: "VEG MENU",
  },
  {
    name: "Non-vegetarian",
    description: "Hearty favorites, made fresh.",
    to: "/food/non-veg",
    image: "https://images.unsplash.com/photo-1544025162-d76694265947?w=900&q=85",
    alt: "Grilled non-vegetarian meal",
    label: "NON-VEG MENU",
  },
];

function Home() {
  return (
    <main>
      <section className="home-carousel" aria-label="Featured dishes">
        <Carousel interval={5000} pause="hover">
          {slides.map((slide) => (
            <Carousel.Item key={slide.title}>
              <img className="d-block w-100 carousel-image" src={slide.image} alt={slide.alt} />
              <Carousel.Caption>
                <p className="carousel-eyebrow">{slide.eyebrow}</p>
                <h1>{slide.title}</h1>
                <p className="carousel-description">{slide.description}</p>
                <Link className="btn btn-danger btn-lg" to={slide.to}>{slide.action}</Link>
              </Carousel.Caption>
            </Carousel.Item>
          ))}
        </Carousel>
      </section>

      <section className="container meal-section">
        <div className="section-heading">
          <div>
            <p className="section-kicker">PICK YOUR PLATE</p>
            <h2>What are you craving?</h2>
          </div>
          <p>Freshly prepared, thoughtfully packed, and ready when you are.</p>
        </div>
        <div className="row g-4">
          {mealTypes.map((meal) => (
            <div className="col-12 col-md-6" key={meal.name}>
              <Link className="meal-card" to={meal.to}>
                <img src={meal.image} alt={meal.alt} loading="lazy" />
                <div className="meal-card-copy">
                  <span>{meal.label}</span>
                  <h3>{meal.name}</h3>
                  <p>{meal.description}</p>
                  <span className="meal-card-action">View dishes <span aria-hidden="true">&#8594;</span></span>
                </div>
              </Link>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

export default Home;