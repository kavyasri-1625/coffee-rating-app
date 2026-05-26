"""
Coffee Rating Application - Flask Backend
Run: python app.py
"""

from flask import Flask, jsonify, request
from flask_cors import CORS
import sqlite3
import os

app = Flask(__name__)
CORS(app)  # Allow frontend to communicate with backend

DB_PATH = os.path.join(os.path.dirname(__file__), "coffee.db")


def get_db():
    """Get a database connection."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row  # Return rows as dicts
    return conn


def init_db():
    """Initialize the database with table and sample data."""
    conn = get_db()
    cursor = conn.cursor()

    # Create table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS coffees (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT NOT NULL,
            image TEXT NOT NULL,
            votes INTEGER DEFAULT 0
        )
    """)

    # Insert sample data only if table is empty
    cursor.execute("SELECT COUNT(*) FROM coffees")
    if cursor.fetchone()[0] == 0:
        sample_coffees = [
            ("Cappuccino", "Rich espresso topped with velvety steamed milk foam.", "cappuccino.jpg"),
            ("Espresso", "Bold, concentrated coffee shot with intense flavor.", "espresso.jpg"),
            ("Latte", "Smooth espresso blended with creamy steamed milk.", "latte.jpg"),
            ("Mocha", "Chocolate-infused espresso with steamed milk and whipped cream.", "mocha.jpg"),
            ("Americano", "Espresso diluted with hot water for a milder taste.", "americano.jpg"),
            ("Cold Brew", "Slow-steeped cold coffee, smooth and refreshing.", "cold_brew.jpg"),
        ]
        cursor.executemany(
            "INSERT INTO coffees (name, description, image) VALUES (?, ?, ?)",
            sample_coffees
        )

    conn.commit()
    conn.close()


@app.route("/coffees", methods=["GET"])
def get_coffees():
    """Return all coffee items sorted by votes descending."""
    conn = get_db()
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM coffees ORDER BY votes DESC")
    rows = cursor.fetchall()
    conn.close()
    return jsonify([dict(row) for row in rows])


@app.route("/vote/<int:coffee_id>", methods=["POST"])
def vote(coffee_id):
    """Increment vote count for a coffee item."""
    conn = get_db()
    cursor = conn.cursor()

    # Check coffee exists
    cursor.execute("SELECT * FROM coffees WHERE id = ?", (coffee_id,))
    coffee = cursor.fetchone()

    if not coffee:
        conn.close()
        return jsonify({"error": "Coffee not found"}), 404

    # Increment vote
    cursor.execute("UPDATE coffees SET votes = votes + 1 WHERE id = ?", (coffee_id,))
    conn.commit()

    # Return updated vote count
    cursor.execute("SELECT votes FROM coffees WHERE id = ?", (coffee_id,))
    updated = cursor.fetchone()
    conn.close()

    return jsonify({"id": coffee_id, "votes": updated["votes"]})


if __name__ == "__main__":
    init_db()
    print("Database initialized. Starting server at http://localhost:5000")
    app.run(debug=True, port=5000)
