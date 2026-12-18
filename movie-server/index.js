import express from "express";
import Database from "better-sqlite3";
import cors from "cors";

const app = express();
const db = new Database("cinema.db");

const buyTicket = db.transaction((id, customer) => {
  const reduceSeat = db.prepare("UPDATE movies SET seats=seats-1 WHERE id = ?");
  reduceSeat.run(id);
  const createTicket = db.prepare(
    `INSERT INTO tickets (customer, movie_id) VALUES (?, ?)`,
  );
  const result = createTicket.run(customer, id);
  return result.lastInsertRowid;
});
const findDeleteTicket = (deleteId) => {
  const deletedSeat = db.prepare(
    "UPDATE movies SET seats = seats + 1 WHERE id = ?",
  );
  deletedSeat.run(deleteId);
  const deletedTicket = db.prepare(`DELETE FROM tickets WHERE id = ?`);
  const result = deletedTicket.run(deleteId);
  return result.lastInsertRowid;
};

app.use(express.json());
app.use(cors());
app.get("/", (req, res) => {
  res.send("hi");
});
app.get("/movies", (req, res) => {
  const result = db.prepare("SELECT * FROM movies").all();
  return res.status(200).json(result);
});
app.get("/movies/:id", (req, res) => {
  const id = Number(req.params.id);
  const movie = db.prepare("SELECT * FROM movies WHERE id = ?").get(id);
  if (movie) {
    return res.status(200).json(movie);
  } else {
    return res.status(404).send("Kino oldsongui");
  }
});
app.get("/tickets", (req, res) => {
  const ticketCustomer = req.query.customer;
  if (ticketCustomer) {
    const customerTickets =
      db.prepare(`SELECT tickets.id, tickets.customer, movies.title  
      FROM tickets
      JOIN movies WHERE tickets.customer = ?`);
    const result = customerTickets.all(ticketCustomer);
    return res.status(200).json(result);
  } else {
    const ticket = db.prepare(`
        SELECT tickets.id, tickets.customer, movies.title
        FROM tickets
        JOIN movies ON tickets.movie_id=movies.id
        `);
    const result = ticket.all();
    return res.status(200).json(result);
  }
});
app.get("/movies/:id/tickets", (req, res) => {
  const id = Number(req.params.id);

  const movieTickets = db.prepare(`SELECT tickets.customer
    FROM tickets
    WHERE movie_id = ?`);
  const result = movieTickets.all(id);

  return res.status(200).json(result);
});

const findMovie = (id) => {
  const movie = db.prepare(`SELECT * FROM tickets WHERE id = ?`).get(id);
  return movie;
};

app.post("/movies/:id/tickets", (req, res) => {
  const id = Number(req.params.id);
  const { customer } = req.body;

  const movie = findMovie(id);
  console.log(movie);

  if (!customer) {
    return res.status(404).send("Neree oruulna uu!");
  }
  if (!movie) {
    return res.status(404).send("Kino oldsongui");
  }
  if (movie.seats === 0) {
    return res.status(400).send("Tasalbar duussan baina!");
  }

  const lastId = buyTicket(id, customer);
  return res.status(201).json({ createrLastID: lastId });
});
app.delete("/tickets/:id", (req, res) => {
  const deleteId = Number(req.params.id);
  const deletedTickets = findDeleteTicket(deleteId);
  return res.status(201).send("Tanii zahialga tsutslagdlaa");
});

app.listen(4000, () => {
  console.log("http://localhost:4000");
});
