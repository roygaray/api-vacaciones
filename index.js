import express from 'express';
import pg from 'pg';

const app = express();
app.use(express.json());

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

app.get('/', (req, res) => {
  res.json({ status: 'API de vacaciones activa' });
});

// 1. Consultar saldo (reemplaza el nodo "Obtener dias libres")
app.get('/dias-libres/:email', async (req, res) => {
  try {
    const email = decodeURIComponent(req.params.email).trim();
    const { rows } = await pool.query(
      'SELECT * FROM dias_libres WHERE LOWER(email) = LOWER($1)',
      [email]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Empleado no encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error('Error en GET /dias-libres/:email:', err);
    res.status(500).json({
      error: err.message || err.code || 'Error al consultar dias_libres',
      code: err.code || null
    });
  }
});

// 2. Descontar días al aprobar (reemplaza el nodo "Execute a SQL query")
app.post('/dias-libres/descontar', async (req, res) => {
  const { email, daysRequested } = req.body;
  try {
    const { rows } = await pool.query(
      'UPDATE dias_libres SET vacation_days = vacation_days - $1 WHERE LOWER(email) = LOWER($2) RETURNING *',
      [Number(daysRequested), String(email).trim()]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Empleado no encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    console.error('Error en POST /dias-libres/descontar:', err);
    res.status(500).json({
      error: err.message || err.code || 'Error al descontar días',
      code: err.code || null
    });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));
