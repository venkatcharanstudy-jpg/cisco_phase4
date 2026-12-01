import "dotenv/config";
import bcrypt from "bcryptjs";
import express from "express";
import jwt from "jsonwebtoken";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getPool, initializeDatabase } from "./db.js";

const app = express();
const port = Number(process.env.PORT || 3001);
const jwtSecret = process.env.JWT_SECRET;
const rootDir = fileURLToPath(new URL("..", import.meta.url));
const clientBuild = resolve(rootDir, "dist");

app.disable("x-powered-by");
app.use(express.json({ limit: "32kb" }));

function validCartId(cartId) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(cartId);
}

function formatCart(rows) {
  const items = rows.map((row) => ({
    productId: row.productId,
    name: row.name,
    category: row.category,
    description: row.description,
    price: Number(row.price),
    imageUrl: row.imageUrl,
    quantity: row.quantity,
    lineTotal: Number(row.price) * row.quantity,
  }));

  return {
    items,
    itemCount: items.reduce((total, item) => total + item.quantity, 0),
    total: items.reduce((total, item) => total + item.lineTotal, 0),
  };
}

async function loadCart(cartId) {
  const pool = getPool();
  await pool.execute("INSERT IGNORE INTO carts (id) VALUES (?)", [cartId]);
  const [rows] = await pool.execute(
    `SELECT ci.product_id AS productId, ci.quantity, p.name, p.category,
            p.description, p.price, p.image_url AS imageUrl
     FROM cart_items ci
     INNER JOIN products p ON p.id = ci.product_id
     WHERE ci.cart_id = ? AND p.is_available = TRUE
     ORDER BY ci.created_at`,
    [cartId],
  );
  return formatCart(rows);
}

app.get("/api/health", async (_request, response) => {
  try {
    await getPool().query("SELECT 1");
    response.json({ status: "ok", database: "connected" });
  } catch {
    response.status(503).json({ status: "error", message: "Database unavailable." });
  }
});

app.get("/api/products", async (request, response, next) => {
  try {
    const category = request.query.category;
    const pool = getPool();
    const [rows] = category && ["veg", "non-veg"].includes(category)
      ? await pool.execute(
        `SELECT id, name, category, description, price, image_url AS imageUrl, tag
         FROM products WHERE is_available = TRUE AND category = ? ORDER BY name`,
        [category],
      )
      : await pool.query(
        `SELECT id, name, category, description, price, image_url AS imageUrl, tag
         FROM products WHERE is_available = TRUE ORDER BY name`,
      );

    response.json(rows.map((row) => ({ ...row, price: Number(row.price) })));
  } catch (error) {
    next(error);
  }
});

app.post("/api/auth/signup", async (request, response, next) => {
  try {
    const firstName = String(request.body.firstName || "").trim();
    const lastName = String(request.body.lastName || "").trim();
    const email = String(request.body.email || "").trim().toLowerCase();
    const mobile = String(request.body.mobile || "").trim();
    const password = String(request.body.password || "");
    const mobileDigits = mobile.replace(/\D/g, "");
    const mobileFormatIsValid = /^\+?[0-9][0-9 ()-]*$/.test(mobile);

    if (firstName.length < 2 || lastName.length < 2) {
      return response.status(400).json({ message: "Enter your first and last name." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return response.status(400).json({ message: "Enter a valid email address." });
    }
    if (!mobileFormatIsValid || mobileDigits.length < 7 || mobileDigits.length > 15) {
      return response.status(400).json({ message: "Enter a valid mobile number." });
    }
    if (password.length < 8) {
      return response.status(400).json({ message: "Password must be at least 8 characters." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const [result] = await getPool().execute(
      `INSERT INTO users (first_name, last_name, email, mobile, password_hash)
       VALUES (?, ?, ?, ?, ?)`,
      [firstName, lastName, email, mobile, passwordHash],
    );

    response.status(201).json({
      message: "Account created. You can now log in.",
      user: { id: result.insertId, firstName, lastName, email, mobile },
    });
  } catch (error) {
    if (error.code === "ER_DUP_ENTRY") {
      return response.status(409).json({ message: "That email or mobile number is already registered." });
    }
    next(error);
  }
});

app.post("/api/auth/login", async (request, response, next) => {
  try {
    const email = String(request.body.email || "").trim().toLowerCase();
    const password = String(request.body.password || "");
    const [rows] = await getPool().execute(
      `SELECT id, first_name AS firstName, last_name AS lastName, email, mobile, password_hash AS passwordHash
       FROM users WHERE email = ? LIMIT 1`,
      [email],
    );

    if (!rows.length || !(await bcrypt.compare(password, rows[0].passwordHash))) {
      return response.status(401).json({ message: "Email or password is incorrect." });
    }
    if (!jwtSecret) {
      throw new Error("JWT_SECRET is not configured.");
    }

    const user = rows[0];
    const token = jwt.sign({ sub: String(user.id) }, jwtSecret, { expiresIn: "7d" });
    delete user.passwordHash;
    response.json({ token, user });
  } catch (error) {
    next(error);
  }
});

app.get("/api/cart/:cartId", async (request, response, next) => {
  try {
    if (!validCartId(request.params.cartId)) {
      return response.status(400).json({ message: "Invalid cart ID." });
    }
    response.json(await loadCart(request.params.cartId));
  } catch (error) {
    next(error);
  }
});

app.post("/api/cart/:cartId/items", async (request, response, next) => {
  try {
    const { cartId } = request.params;
    const productId = String(request.body.productId || "");
    const quantity = Number(request.body.quantity || 1);
    if (!validCartId(cartId) || !productId || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return response.status(400).json({ message: "Invalid cart item." });
    }

    const pool = getPool();
    const [productsFound] = await pool.execute(
      "SELECT id FROM products WHERE id = ? AND is_available = TRUE",
      [productId],
    );
    if (!productsFound.length) {
      return response.status(404).json({ message: "Product not found." });
    }

    await pool.execute("INSERT IGNORE INTO carts (id) VALUES (?)", [cartId]);
    await pool.execute(
      `INSERT INTO cart_items (cart_id, product_id, quantity) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE quantity = LEAST(quantity + VALUES(quantity), 99)`,
      [cartId, productId, quantity],
    );
    response.json(await loadCart(cartId));
  } catch (error) {
    next(error);
  }
});

app.patch("/api/cart/:cartId/items/:productId", async (request, response, next) => {
  try {
    const { cartId, productId } = request.params;
    const quantity = Number(request.body.quantity);
    if (!validCartId(cartId) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      return response.status(400).json({ message: "Quantity must be between 1 and 99." });
    }
    await getPool().execute(
      "UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND product_id = ?",
      [quantity, cartId, productId],
    );
    response.json(await loadCart(cartId));
  } catch (error) {
    next(error);
  }
});

app.delete("/api/cart/:cartId/items/:productId", async (request, response, next) => {
  try {
    const { cartId, productId } = request.params;
    if (!validCartId(cartId)) {
      return response.status(400).json({ message: "Invalid cart ID." });
    }
    await getPool().execute(
      "DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?",
      [cartId, productId],
    );
    response.json(await loadCart(cartId));
  } catch (error) {
    next(error);
  }
});

app.use(express.static(clientBuild));
app.use((request, response, next) => {
  if (request.method === "GET" && !request.path.startsWith("/api/")) {
    return response.sendFile(resolve(clientBuild, "index.html"), (error) => {
      if (error) next(error);
    });
  }
  next();
});

app.use((error, _request, response, _next) => {
  console.error(error.message);
  response.status(500).json({ message: "Something went wrong. Please try again." });
});

try {
  if (!jwtSecret) {
    throw new Error("Set JWT_SECRET in your environment before starting the API.");
  }
  await initializeDatabase();
  app.listen(port, "0.0.0.0", () => {
    console.log(`GoodFood API ready on port ${port}.`);
  });
} catch (error) {
  console.error(`Could not start GoodFood: ${error.message}`);
  process.exitCode = 1;
}