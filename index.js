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
    const { rows } = await pool.query(
      'SELECT id, email, vacation_days, sick_days FROM dias_libres WHERE email = $1',
      [req.params.email]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Empleado no encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 2. Descontar días al aprobar (reemplaza el nodo "Execute a SQL query")
app.post('/dias-libres/descontar', async (req, res) => {
  const { email, daysRequested } = req.body;
  try {
    const { rows } = await pool.query(
      'UPDATE dias_libres SET vacation_days = vacation_days - $1 WHERE email = $2 RETURNING *',
      [Number(daysRequested), email]
    );
    if (!rows.length) {
      return res.status(404).json({ error: 'Empleado no encontrado' });
    }
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor corriendo en puerto ${PORT}`));