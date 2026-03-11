import express from "express";
import cors from "cors";
import { createServer as createViteServer } from "vite";
import { createClient } from "@supabase/supabase-js";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const supabaseUrl = process.env.SUPABASE_URL || "";
const supabaseKey = process.env.SUPABASE_ANON_KEY || "";

if (!supabaseUrl || !supabaseKey) {
  console.warn("SUPABASE_URL or SUPABASE_ANON_KEY is missing. Please check your .env file.");
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // Auth API
  app.post("/api/login", async (req, res) => {
    const { username, password, type } = req.body;
    
    if (type === 'SSP') {
      const { data: user, error } = await supabase
        .from('admin_users')
        .select('*')
        .eq('username', username)
        .eq('password', password)
        .single();

      if (user) {
        res.json({ success: true, role: 'SSP' });
      } else {
        res.status(401).json({ error: "Identifiants invalides" });
      }
    } else {
      const { data: station, error } = await supabase
        .from('stations')
        .select('*')
        .eq('id', username)
        .eq('password', password)
        .single();

      if (station) {
        res.json({ success: true, role: 'SRS', station_id: station.id });
      } else {
        res.status(401).json({ error: "Mot de passe incorrect pour cette station" });
      }
    }
  });

  app.post("/api/stations/:id/update-password", async (req, res) => {
    const { id } = req.params;
    const { password } = req.body;
    await supabase.from('stations').update({ password }).eq('id', id);
    res.json({ success: true });
  });

  // API Routes
  app.get("/api/stations", async (req, res) => {
    const { data: stations, error } = await supabase.from('stations').select('*').order('name');
    res.json(stations || []);
  });

  app.post("/api/stations/:id/toggle-freeze", async (req, res) => {
    const { id } = req.params;
    const { is_frozen } = req.body;
    await supabase.from('stations').update({ is_frozen: is_frozen ? 1 : 0 }).eq('id', id);
    res.json({ success: true });
  });

  // Chauffeurs API
  app.get("/api/chauffeurs", async (req, res) => {
    const { station_id } = req.query;
    let query = supabase.from('chauffeurs').select('*');
    if (station_id) {
      query = query.eq('station_id', station_id);
    }
    const { data: chauffeurs } = await query.order('name');
    res.json(chauffeurs || []);
  });

  app.post("/api/chauffeurs", async (req, res) => {
    const { name, station_id, ppr, telephone } = req.body;
    const { data, error } = await supabase
      .from('chauffeurs')
      .insert([{ name, station_id, ppr, telephone }])
      .select()
      .single();
    res.json({ id: data?.id });
  });

  app.delete("/api/chauffeurs/:id", async (req, res) => {
    await supabase.from('chauffeurs').delete().eq('id', req.params.id);
    res.json({ success: true });
  });

  // Vehicules API
  app.get("/api/vehicules", async (req, res) => {
    const { station_id } = req.query;
    let query = supabase.from('vehicules').select('*');
    if (station_id) {
      query = query.eq('station_id', station_id);
    }
    const { data: vehicules } = await query.order('matricule');
    res.json(vehicules || []);
  });

  app.post("/api/vehicules", async (req, res) => {
    const { matricule, station_id } = req.body;
    const { data, error } = await supabase
      .from('vehicules')
      .insert([{ matricule, station_id }])
      .select()
      .single();
    res.json({ id: data?.id });
  });

  app.delete("/api/vehicules/:id", async (req, res) => {
    await supabase.from('vehicules').delete().eq('id', req.params.id);
    res.json({ success: true });
  });

  app.get("/api/dotations", async (req, res) => {
    const { station_id, start_date, end_date } = req.query;
    let query = supabase.from('dotations').select('*, stations(name)');

    if (station_id) query = query.eq('station_id', station_id);
    if (start_date) query = query.gte('date', start_date);
    if (end_date) query = query.lte('date', end_date);

    const { data: dotations } = await query.order('date', { ascending: false });
    
    // Flatten the station name
    const formatted = dotations?.map(d => ({
      ...d,
      station_name: (d as any).stations?.name
    }));
    
    res.json(formatted || []);
  });

  app.post("/api/dotations", async (req, res) => {
    const { station_id, date, matricule, quantite_dotee, quantite_consommee, observations } = req.body;
    
    const { data: station } = await supabase.from('stations').select('is_frozen').eq('id', station_id).single();
    if (station?.is_frozen) {
      return res.status(403).json({ error: "Station is frozen" });
    }

    const { data, error } = await supabase
      .from('dotations')
      .insert([{ station_id, date, matricule, quantite_dotee, quantite_consommee, observations }])
      .select()
      .single();
    res.json({ id: data?.id });
  });

  app.get("/api/missions", async (req, res) => {
    const { station_id, start_date, end_date } = req.query;
    let query = supabase.from('missions').select('*, stations(name)');

    if (station_id) query = query.eq('station_id', station_id);
    if (start_date) query = query.gte('date_mission', start_date);
    if (end_date) query = query.lte('date_mission', end_date);

    const { data: missions } = await query.order('date_mission', { ascending: false });
    
    const formatted = missions?.map(m => ({
      ...m,
      station_name: (m as any).stations?.name
    }));
    
    res.json(formatted || []);
  });

  app.put("/api/dotations/:id", async (req, res) => {
    const { id } = req.params;
    const { station_id, date, matricule, quantite_dotee, quantite_consommee, observations } = req.body;
    
    const { data: station } = await supabase.from('stations').select('is_frozen').eq('id', station_id).single();
    if (station?.is_frozen) {
      return res.status(403).json({ error: "Station is frozen" });
    }

    await supabase.from('dotations').update({ 
      station_id, date, matricule, quantite_dotee, quantite_consommee, observations 
    }).eq('id', id);
    res.json({ success: true });
  });

  app.delete("/api/dotations/:id", async (req, res) => {
    const { id } = req.params;
    const { data: dotation } = await supabase.from('dotations').select('station_id').eq('id', id).single();
    if (dotation) {
      const { data: station } = await supabase.from('stations').select('is_frozen').eq('id', dotation.station_id).single();
      if (station?.is_frozen) {
        return res.status(403).json({ error: "Station is frozen" });
      }
    }
    await supabase.from('dotations').delete().eq('id', id);
    res.json({ success: true });
  });

  app.put("/api/missions/:id", async (req, res) => {
    const { id } = req.params;
    const { 
      station_id, date_mission, objet, matricule, consommation_moyenne, 
      chauffeur, destination, date_depart, date_retour, distance, observations 
    } = req.body;

    const { data: station } = await supabase.from('stations').select('is_frozen').eq('id', station_id).single();
    if (station?.is_frozen) {
      return res.status(403).json({ error: "Station is frozen" });
    }

    await supabase.from('missions').update({ 
      station_id, date_mission, objet, matricule, consommation_moyenne, 
      chauffeur, destination, date_depart, date_retour, distance, observations
    }).eq('id', id);
    res.json({ success: true });
  });

  app.delete("/api/missions/:id", async (req, res) => {
    const { id } = req.params;
    const { data: mission } = await supabase.from('missions').select('station_id').eq('id', id).single();
    if (mission) {
      const { data: station } = await supabase.from('stations').select('is_frozen').eq('id', mission.station_id).single();
      if (station?.is_frozen) {
        return res.status(403).json({ error: "Station is frozen" });
      }
    }
    await supabase.from('missions').delete().eq('id', id);
    res.json({ success: true });
  });

  app.post("/api/missions", async (req, res) => {
    const { 
      station_id, date_mission, objet, matricule, consommation_moyenne, 
      chauffeur, destination, date_depart, date_retour, distance, observations 
    } = req.body;

    const { data: station } = await supabase.from('stations').select('is_frozen').eq('id', station_id).single();
    if (station?.is_frozen) {
      return res.status(403).json({ error: "Station is frozen" });
    }

    const { data, error } = await supabase
      .from('missions')
      .insert([{ 
        station_id, date_mission, objet, matricule, consommation_moyenne, 
        chauffeur, destination, date_depart, date_retour, distance, observations
      }])
      .select()
      .single();
    res.json({ id: data?.id });
  });

  app.get("/api/stats", async (req, res) => {
    const { station_id } = req.query;
    
    // Total Dotations & Consomme
    let dotQuery = supabase.from('dotations').select('quantite_dotee, quantite_consommee, date, matricule');
    if (station_id) dotQuery = dotQuery.eq('station_id', station_id);
    const { data: dotData } = await dotQuery;
    
    const totalDotations = dotData?.reduce((acc, d) => acc + (d.quantite_dotee || 0), 0) || 0;
    const totalConsomme = dotData?.reduce((acc, d) => acc + (d.quantite_consommee || 0), 0) || 0;

    // Station Stats
    const { data: stations } = await supabase.from('stations').select('id, name');
    const stationStats = await Promise.all(stations?.map(async (s) => {
      let sQuery = supabase.from('dotations').select('quantite_dotee, quantite_consommee').eq('station_id', s.id);
      const { data: sData } = await sQuery;
      return {
        name: s.name,
        dotee: sData?.reduce((acc, d) => acc + (d.quantite_dotee || 0), 0) || 0,
        consommee: sData?.reduce((acc, d) => acc + (d.quantite_consommee || 0), 0) || 0
      };
    }) || []);

    // Monthly Trends
    // This is a bit tricky with Supabase without RPC, but we can do it in JS
    const trendsMap: Record<string, number> = {};
    dotData?.forEach(d => {
      const month = d.date?.substring(0, 7); // YYYY-MM
      if (month) {
        trendsMap[month] = (trendsMap[month] || 0) + (d.quantite_consommee || 0);
      }
    });
    const monthlyTrends = Object.entries(trendsMap)
      .map(([month, consommee]) => ({ month, consommee }))
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-12);

    // Top Vehicles
    const vehicleMap: Record<string, number> = {};
    dotData?.forEach(d => {
      if (d.matricule) {
        vehicleMap[d.matricule] = (vehicleMap[d.matricule] || 0) + (d.quantite_consommee || 0);
      }
    });
    const topVehicles = Object.entries(vehicleMap)
      .map(([matricule, total]) => ({ matricule, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    // Mission Stats
    let missQuery = supabase.from('missions').select('distance, consommation_moyenne');
    if (station_id) missQuery = missQuery.eq('station_id', station_id);
    const { data: missData } = await missQuery;
    
    const total_missions = missData?.length || 0;
    const total_distance = missData?.reduce((acc, m) => acc + (m.distance || 0), 0) || 0;
    const avg_conso = total_missions > 0 
      ? missData?.reduce((acc, m) => acc + (m.consommation_moyenne || 0), 0)! / total_missions 
      : 0;

    res.json({
      totalDotations,
      totalConsomme,
      stationStats: station_id ? stationStats.filter(s => stations?.find(st => st.id === station_id)?.name === s.name) : stationStats,
      monthlyTrends,
      topVehicles,
      missionStats: {
        total_missions,
        total_distance,
        avg_conso
      }
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
