import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Fuel, 
  MapPin, 
  Settings, 
  LogOut, 
  Plus, 
  Filter, 
  Calendar, 
  ChevronRight,
  Lock,
  Unlock,
  BarChart3,
  Search,
  AlertCircle,
  Edit2,
  Trash2,
  Download,
  FileSpreadsheet,
  FileText,
  TrendingUp,
  Truck,
  Navigation
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart,
  Pie,
  LineChart,
  Line,
  Legend
} from 'recharts';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from './lib/utils';
import { Station, Dotation, Mission, Stats, UserRole } from './types';

export default function App() {
  const [role, setRole] = useState<UserRole | null>(null);
  const [currentStationId, setCurrentStationId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'dashboard' | 'dotations' | 'missions' | 'admin' | 'config' | 'reports'>('dashboard');
  
  const [stations, setStations] = useState<Station[]>([]);
  const [dotations, setDotations] = useState<Dotation[]>([]);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [chauffeurs, setChauffeurs] = useState<any[]>([]);
  const [vehicules, setVehicules] = useState<any[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  
  const [filters, setFilters] = useState({
    station_id: '',
    start_date: '',
    end_date: ''
  });

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [isLoadingStations, setIsLoadingStations] = useState(true);

  useEffect(() => {
    const init = async () => {
      setIsLoadingStations(true);
      await fetchStations();
      await fetchStats();
      if (role) {
        await fetchChauffeurs();
        await fetchVehicules();
      }
      setIsLoadingStations(false);
    };
    init();
  }, [activeTab, role]); // Also refetch when role changes (logout)

  useEffect(() => {
    if (role) {
      fetchDotations();
      fetchMissions();
      fetchChauffeurs();
      fetchVehicules();
    }
  }, [role, filters, activeTab]);

  const fetchStations = async () => {
    try {
      console.log("Fetching stations...");
      const res = await fetch('/api/stations');
      if (!res.ok) throw new Error("API Error");
      const data = await res.json();
      console.log("Stations received:", data);
      if (data && data.length > 0) {
        setStations(data);
      } else {
        console.warn("No stations in DB, using fallback");
        setStations([
          { id: "sidi_amira", name: "Sidi Amira", is_frozen: 0 },
          { id: "azrou", name: "Azrou", is_frozen: 0 },
          { id: "chefchaouen", name: "Chefchaouen", is_frozen: 0 },
          { id: "marrakech", name: "Marrakech", is_frozen: 0 },
          { id: "ain_beni_methar", name: "Ain Béni Methar", is_frozen: 0 }
        ]);
      }
    } catch (error) {
      console.error("Failed to fetch stations, using fallback", error);
      setStations([
        { id: "sidi_amira", name: "Sidi Amira", is_frozen: 0 },
        { id: "azrou", name: "Azrou", is_frozen: 0 },
        { id: "chefchaouen", name: "Chefchaouen", is_frozen: 0 },
        { id: "marrakech", name: "Marrakech", is_frozen: 0 },
        { id: "ain_beni_methar", name: "Ain Béni Methar", is_frozen: 0 }
      ]);
    }
  };

  const fetchDotations = async () => {
    try {
      console.log("Fetching dotations with filters:", filters);
      const query = new URLSearchParams(filters).toString();
      const res = await fetch(`/api/dotations?${query}`);
      const data = await res.json();
      setDotations(data);
    } catch (error) {
      console.error("Failed to fetch dotations", error);
    }
  };

  const fetchMissions = async () => {
    try {
      console.log("Fetching missions with filters:", filters);
      const query = new URLSearchParams(filters).toString();
      const res = await fetch(`/api/missions?${query}`);
      const data = await res.json();
      setMissions(data);
    } catch (error) {
      console.error("Failed to fetch missions", error);
    }
  };

  const fetchStats = async () => {
    try {
      console.log("Fetching stats...");
      const params = new URLSearchParams();
      if (role === 'SRS' && currentStationId) {
        params.append('station_id', currentStationId);
      }
      const res = await fetch(`/api/stats?${params.toString()}`);
      const data = await res.json();
      console.log("Stats received:", data);
      setStats(data);
    } catch (error) {
      console.error("Failed to fetch stats", error);
    }
  };

  const fetchChauffeurs = async () => {
    try {
      const params = new URLSearchParams();
      if (role === 'SRS' && currentStationId) {
        params.append('station_id', currentStationId);
      }
      const res = await fetch(`/api/chauffeurs?${params.toString()}`);
      const data = await res.json();
      setChauffeurs(data);
    } catch (error) {
      console.error("Failed to fetch chauffeurs", error);
    }
  };

  const fetchVehicules = async () => {
    try {
      const params = new URLSearchParams();
      if (role === 'SRS' && currentStationId) {
        params.append('station_id', currentStationId);
      }
      const res = await fetch(`/api/vehicules?${params.toString()}`);
      const data = await res.json();
      setVehicules(data);
    } catch (error) {
      console.error("Failed to fetch vehicules", error);
    }
  };

  const toggleFreeze = async (id: string, currentStatus: number) => {
    try {
      console.log(`Toggling freeze for station ${id}. Current status: ${currentStatus}`);
      const res = await fetch(`/api/stations/${id}/toggle-freeze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_frozen: currentStatus === 1 ? 0 : 1 })
      });
      if (res.ok) {
        console.log("Freeze toggled successfully");
        await fetchStations();
        await fetchStats();
        alert("Statut de la station mis à jour avec succès");
      } else {
        alert("Erreur lors du changement de statut");
      }
    } catch (error) {
      console.error("Failed to toggle freeze", error);
      alert("Erreur technique lors du changement de statut");
    }
  };

  const handleExportExcel = (data: any[], filename: string) => {
    const worksheet = XLSX.utils.json_to_sheet(data);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Data");
    XLSX.writeFile(workbook, `${filename}_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  const handleExportPDF = (data: any[], title: string, columns: string[], keys: string[]) => {
    const doc = new jsPDF();
    doc.text(title, 14, 15);
    
    const tableData = data.map(item => keys.map(key => item[key]));
    
    autoTable(doc, {
      head: [columns],
      body: tableData,
      startY: 25,
    });
    
    doc.save(`${title.toLowerCase().replace(/\s+/g, '_')}_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Êtes-vous sûr de vouloir supprimer cet élément ?")) return;
    
    console.log(`Deleting item ${id} from ${activeTab}`);
    const endpoint = activeTab === 'dotations' ? `/api/dotations/${id}` : `/api/missions/${id}`;
    try {
      const res = await fetch(endpoint, { method: 'DELETE' });
      if (res.ok) {
        console.log("Deleted successfully");
        await fetchDotations();
        await fetchMissions();
        await fetchStats();
        alert("Élément supprimé avec succès");
      } else {
        const err = await res.json();
        alert(err.error || "Erreur lors de la suppression");
      }
    } catch (error) {
      console.error("Delete error", error);
      alert("Erreur technique lors de la suppression");
    }
  };

  const [loginPassword, setLoginPassword] = useState('');
  const [selectedStationForLogin, setSelectedStationForLogin] = useState<string | null>(null);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const handleLogin = async (type: 'SSP' | 'SRS', username: string) => {
    setIsLoggingIn(true);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password: loginPassword, type })
      });
      
      if (res.ok) {
        const data = await res.json();
        setRole(data.role);
        if (data.role === 'SRS') {
          setCurrentStationId(data.station_id);
          setFilters(f => ({ ...f, station_id: data.station_id }));
        }
        setLoginPassword('');
        setSelectedStationForLogin(null);
      } else {
        const err = await res.json();
        alert(err.error || "Échec de l'authentification");
      }
    } catch (error) {
      console.error("Login error:", error);
      alert("Erreur de connexion au serveur");
    } finally {
      setIsLoggingIn(false);
    }
  };

  if (!role) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl p-8 shadow-2xl">
          <div className="flex flex-col items-center mb-8">
            <div className="w-16 h-16 bg-black rounded-2xl flex items-center justify-center mb-4">
              <Fuel className="text-white w-8 h-8" />
            </div>
            <h1 className="text-2xl font-bold text-black">Gazoil Manager</h1>
            <p className="text-gray-500 text-sm">Système de gestion des dotations</p>
          </div>
          
          <div className="space-y-6">
            {/* SSP Login Section */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase text-gray-400 tracking-widest">Accès Administrateur</h3>
              <div className="space-y-2">
                <input 
                  type="password" 
                  placeholder="Mot de passe SSP" 
                  value={selectedStationForLogin === 'SSP' ? loginPassword : ''}
                  onChange={(e) => {
                    setSelectedStationForLogin('SSP');
                    setLoginPassword(e.target.value);
                  }}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black/5"
                />
                <button 
                  onClick={() => handleLogin('SSP', 'admin')}
                  disabled={isLoggingIn || selectedStationForLogin !== 'SSP' || !loginPassword}
                  className="w-full py-4 px-6 bg-black text-white rounded-xl font-semibold hover:bg-gray-800 transition-all flex items-center justify-between group disabled:opacity-50"
                >
                  <span>Connexion SSP</span>
                  <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            </div>
            
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200"></div>
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white px-2 text-gray-400">Accès Stations SRS</span>
              </div>
            </div>

            {/* SRS Login Section */}
            <div className="space-y-3">
              <select 
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none"
                onChange={(e) => setSelectedStationForLogin(e.target.value)}
                value={selectedStationForLogin && selectedStationForLogin !== 'SSP' ? selectedStationForLogin : ''}
              >
                <option value="">Sélectionner une station</option>
                {stations.map(s => (
                  <option key={s.id} value={s.id}>{s.name} {s.is_frozen === 1 ? '(Gelée)' : ''}</option>
                ))}
              </select>

              {selectedStationForLogin && selectedStationForLogin !== 'SSP' && (
                <div className="space-y-2 animate-in fade-in slide-in-from-top-2">
                  <input 
                    type="password" 
                    placeholder="Mot de passe Station" 
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-black/5"
                  />
                  <button 
                    onClick={() => handleLogin('SRS', selectedStationForLogin)}
                    disabled={isLoggingIn || !loginPassword}
                    className="w-full py-4 px-6 bg-gray-900 text-white rounded-xl font-semibold hover:bg-black transition-all flex items-center justify-between group disabled:opacity-50"
                  >
                    <span>Connexion {stations.find(s => s.id === selectedStationForLogin)?.name}</span>
                    <ChevronRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              )}
            </div>

            {isLoadingStations && (
              <div className="py-4 text-center text-gray-400 text-sm animate-pulse">
                Chargement des stations...
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  const isStationFrozen = stations.find(s => s.id === currentStationId)?.is_frozen === 1;

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex">
      {/* Sidebar */}
      <aside className="w-64 bg-black text-white flex flex-col fixed h-full">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center">
            <Fuel className="text-black w-6 h-6" />
          </div>
          <div>
            <h2 className="font-bold text-lg leading-tight">SSP Gazoil</h2>
            <p className="text-[10px] text-gray-400 uppercase tracking-widest">{role}</p>
          </div>
        </div>

        <nav className="flex-1 px-4 space-y-2 mt-8">
          <NavItem 
            icon={<LayoutDashboard size={20} />} 
            label="Tableau de bord" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <NavItem 
            icon={<Fuel size={20} />} 
            label="Dotations (Tab 1)" 
            active={activeTab === 'dotations'} 
            onClick={() => setActiveTab('dotations')} 
          />
          <NavItem 
            icon={<MapPin size={20} />} 
            label="Missions (Tab 2)" 
            active={activeTab === 'missions'} 
            onClick={() => setActiveTab('missions')} 
          />
          <NavItem 
            icon={<Settings size={20} />} 
            label="Paramétrage" 
            active={activeTab === 'config'} 
            onClick={() => setActiveTab('config')} 
          />
          <NavItem 
            icon={<FileText size={20} />} 
            label="Rapports" 
            active={activeTab === 'reports'} 
            onClick={() => setActiveTab('reports')} 
          />
            {role === 'SSP' && (
              <NavItem 
                icon={<Lock size={20} />} 
                label="Gestion Accès" 
                active={activeTab === 'admin'} 
                onClick={() => setActiveTab('admin')} 
              />
            )}
          </nav>

        <div className="p-4 mt-auto">
          <button 
            onClick={() => {
              setRole(null);
              setCurrentStationId('');
              setFilters({ station_id: '', start_date: '', end_date: '' });
            }}
            className="w-full flex items-center gap-3 px-4 py-3 text-gray-400 hover:text-white hover:bg-white/10 rounded-xl transition-all"
          >
            <LogOut size={20} />
            <span className="font-medium">Déconnexion</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8">
        <header className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-black">
              {activeTab === 'dashboard' && "Tableau de bord"}
              {activeTab === 'dotations' && "Situation des dotations"}
              {activeTab === 'missions' && "Situation des missions"}
              {activeTab === 'admin' && "Gestion des accès"}
              {activeTab === 'config' && "Paramétrage du système"}
            </h1>
            <p className="text-gray-500 mt-1">
              Bienvenue, {role === 'SSP' ? 'Administrateur SSP' : stations.find(s => s.id === currentStationId)?.name}
            </p>
          </div>

          <div className="flex items-center gap-4">
            {role === 'SRS' && isStationFrozen && (
              <div className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg border border-red-100 animate-pulse">
                <AlertCircle size={18} />
                <span className="text-sm font-medium">Accès gelé par SSP</span>
              </div>
            )}
            <div className="bg-white p-2 rounded-xl shadow-sm border border-gray-100 flex items-center gap-2">
              <Calendar size={18} className="text-gray-400" />
              <span className="text-sm font-medium">{format(new Date(), 'dd MMMM yyyy', { locale: fr })}</span>
            </div>
            <button 
              onClick={() => {
                fetchStations();
                fetchDotations();
                fetchMissions();
                fetchStats();
                fetchChauffeurs();
                fetchVehicules();
              }}
              className="p-2 bg-white rounded-xl shadow-sm border border-gray-100 hover:bg-gray-50 transition-colors"
              title="Actualiser les données"
            >
              <Search size={18} className="text-gray-400" />
            </button>
          </div>
        </header>

        {activeTab === 'reports' && (
          <div className="space-y-8">
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100">
              <div className="flex justify-between items-center mb-8">
                <div>
                  <h3 className="text-xl font-bold">Générateur de Rapports Professionnels</h3>
                  <p className="text-gray-500 text-sm">Exportez vos données consolidées au format Excel ou PDF</p>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={() => {
                      const combinedData = [
                        { section: '--- DOTATIONS ---' },
                        ...dotations.map(d => ({
                          Station: d.station_name,
                          Date: d.date,
                          Matricule: d.matricule,
                          'Quantité Dotée': d.quantite_dotee,
                          'Quantité Consommée': d.quantite_consommee,
                          Observations: d.observations
                        })),
                        { section: '' },
                        { section: '--- MISSIONS ---' },
                        ...missions.map(m => ({
                          Station: m.station_name,
                          Date: m.date_mission,
                          Objet: m.objet,
                          Matricule: m.matricule,
                          Chauffeur: m.chauffeur,
                          Distance: m.distance,
                          Observations: m.observations
                        }))
                      ];
                      handleExportExcel(combinedData, 'rapport_complet');
                    }}
                    className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-all shadow-lg shadow-green-100"
                  >
                    <FileSpreadsheet size={20} />
                    Rapport Complet Excel
                  </button>
                  <button 
                    onClick={() => {
                      const doc = new jsPDF();
                      doc.setFontSize(20);
                      doc.text('Rapport d\'Activité Gazoil', 14, 20);
                      doc.setFontSize(10);
                      doc.text(`Généré le: ${format(new Date(), 'dd/MM/yyyy HH:mm')}`, 14, 30);
                      
                      doc.setFontSize(14);
                      doc.text('1. Résumé des Dotations', 14, 45);
                      autoTable(doc, {
                        head: [['Station', 'Date', 'Matricule', 'Dotation', 'Conso']],
                        body: dotations.map(d => [d.station_name, d.date, d.matricule, d.quantite_dotee, d.quantite_consommee]),
                        startY: 50,
                      });

                      const finalY = (doc as any).lastAutoTable.finalY + 15;
                      doc.text('2. Résumé des Missions', 14, finalY);
                      autoTable(doc, {
                        head: [['Station', 'Date', 'Objet', 'Matricule', 'Chauffeur', 'Km']],
                        body: missions.map(m => [m.station_name, m.date_mission, m.objet, m.matricule, m.chauffeur, m.distance]),
                        startY: finalY + 5,
                      });

                      doc.save(`rapport_professionnel_${format(new Date(), 'yyyyMMdd')}.pdf`);
                    }}
                    className="flex items-center gap-2 px-6 py-3 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-all shadow-lg shadow-red-100"
                  >
                    <FileText size={20} />
                    Rapport Professionnel PDF
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100">
                  <h4 className="font-bold mb-4 flex items-center gap-2">
                    <Fuel size={18} />
                    Données Dotations
                  </h4>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• {dotations.length} enregistrements de dotations</li>
                    <li>• Volume total: {stats?.totalDotations.toLocaleString()} L</li>
                    <li>• Consommation totale: {stats?.totalConsomme.toLocaleString()} L</li>
                  </ul>
                </div>
                <div className="p-6 bg-gray-50 rounded-2xl border border-gray-100">
                  <h4 className="font-bold mb-4 flex items-center gap-2">
                    <Truck size={18} />
                    Données Missions
                  </h4>
                  <ul className="space-y-2 text-sm text-gray-600">
                    <li>• {missions.length} missions enregistrées</li>
                    <li>• Distance totale: {stats?.missionStats.total_distance.toLocaleString()} Km</li>
                    <li>• Consommation moyenne: {stats?.missionStats.avg_conso.toFixed(2)} L/100</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        )}
        {activeTab === 'dashboard' && (
          <div className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <StatCard 
                title="Total Dotations" 
                value={`${stats?.totalDotations.toLocaleString()} L`} 
                icon={<Fuel className="text-black" />}
                trend="Volume total alloué"
              />
              <StatCard 
                title="Consommation" 
                value={`${stats?.totalConsomme.toLocaleString()} L`} 
                icon={<BarChart3 className="text-black" />}
                trend={`${stats ? Math.round((stats.totalConsomme / stats.totalDotations) * 100) : 0}% du total`}
              />
              <StatCard 
                title="Distance Totale" 
                value={`${stats?.missionStats.total_distance.toLocaleString()} Km`} 
                icon={<Navigation className="text-black" />}
                trend={`${stats?.missionStats.total_missions} missions effectuées`}
              />
              <StatCard 
                title="Conso. Moyenne" 
                value={`${(stats?.missionStats.avg_conso || 0).toFixed(2)} L/100`} 
                icon={<TrendingUp className="text-black" />}
                trend="Moyenne sur toutes les missions"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Consumption by Station - ONLY FOR SSP */}
              {role === 'SSP' && (
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="font-bold text-lg">Consommation par Station</h3>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => handleExportExcel(stats?.stationStats || [], 'conso_stations')}
                        className="p-2 hover:bg-gray-50 rounded-lg text-gray-400"
                        title="Export Excel"
                      >
                        <FileSpreadsheet size={18} />
                      </button>
                    </div>
                  </div>
                  <div className="h-80">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats?.stationStats}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F1F1" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6B7280'}} />
                        <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6B7280'}} />
                        <Tooltip 
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Bar dataKey="consommee" fill="#000000" radius={[4, 4, 0, 0]} barSize={40} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* Monthly Trends */}
              <div className={cn("bg-white p-6 rounded-2xl shadow-sm border border-gray-100", role === 'SRS' && "lg:col-span-2")}>
                <div className="flex justify-between items-center mb-6">
                  <h3 className="font-bold text-lg">Évolution Mensuelle</h3>
                  <button 
                    onClick={() => handleExportExcel(stats?.monthlyTrends || [], 'tendances_mensuelles')}
                    className="p-2 hover:bg-gray-50 rounded-lg text-gray-400"
                  >
                    <FileSpreadsheet size={18} />
                  </button>
                </div>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={stats?.monthlyTrends}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F1F1" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6B7280'}} />
                      <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6B7280'}} />
                      <Tooltip 
                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                      />
                      <Line type="monotone" dataKey="consommee" stroke="#000000" strokeWidth={3} dot={{ r: 6, fill: '#000000' }} activeDot={{ r: 8 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Top Vehicles */}
              <div className="lg:col-span-1 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                <h3 className="font-bold text-lg mb-6">Top 5 Véhicules (Conso)</h3>
                <div className="space-y-4">
                  {stats?.topVehicles.map((v, i) => (
                    <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-xl">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-black text-white rounded-lg flex items-center justify-center font-bold text-xs">
                          {i + 1}
                        </div>
                        <span className="font-medium text-sm">{v.matricule}</span>
                      </div>
                      <span className="font-bold text-sm">{v.total.toLocaleString()} L</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Distribution Pie - ONLY FOR SSP */}
              {role === 'SSP' && (
                <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
                  <h3 className="font-bold text-lg mb-6">Répartition par Station</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats?.stationStats}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="consommee"
                        >
                          {stats?.stationStats.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={['#0F172A', '#1E293B', '#334155', '#475569', '#64748B'][index % 5]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Legend verticalAlign="middle" align="right" layout="vertical" />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {(activeTab === 'dotations' || activeTab === 'missions') && (
          <div className="space-y-6">
            {/* Filters */}
            <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg border border-gray-200">
                <Filter size={16} className="text-gray-400" />
                <span className="text-xs font-bold uppercase text-gray-500">Filtres</span>
              </div>
              
              {role === 'SSP' && (
                <select 
                  value={filters.station_id}
                  onChange={(e) => setFilters(f => ({ ...f, station_id: e.target.value }))}
                  className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-black/5"
                >
                  <option value="">Toutes les stations</option>
                  {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              )}

              <div className="flex items-center gap-2">
                <input 
                  type="date" 
                  value={filters.start_date}
                  onChange={(e) => setFilters(f => ({ ...f, start_date: e.target.value }))}
                  className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
                <span className="text-gray-400">à</span>
                <input 
                  type="date" 
                  value={filters.end_date}
                  onChange={(e) => setFilters(f => ({ ...f, end_date: e.target.value }))}
                  className="bg-white border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none"
                />
              </div>

              <div className="flex items-center gap-2 ml-auto">
                <button 
                  onClick={() => {
                    if (activeTab === 'dotations') {
                      handleExportExcel(dotations, 'dotations');
                    } else {
                      handleExportExcel(missions, 'missions');
                    }
                  }}
                  className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium hover:bg-gray-50 transition-all"
                  title="Exporter vers Excel"
                >
                  <FileSpreadsheet size={18} className="text-green-600" />
                  <span className="hidden sm:inline">Excel</span>
                </button>
                <button 
                  onClick={() => {
                    if (activeTab === 'dotations') {
                      handleExportPDF(
                        dotations, 
                        'Rapport des Dotations', 
                        ['Station', 'Date', 'Matricule', 'Dotation', 'Consommé', 'Observations'],
                        ['station_name', 'date', 'matricule', 'quantite_dotee', 'quantite_consommee', 'observations']
                      );
                    } else {
                      handleExportPDF(
                        missions, 
                        'Rapport des Missions', 
                        ['Station', 'Date', 'Objet', 'Matricule', 'Chauffeur', 'Distance'],
                        ['station_name', 'date_mission', 'objet', 'matricule', 'chauffeur', 'distance']
                      );
                    }
                  }}
                  className="flex items-center gap-2 px-3 py-2 bg-white border border-gray-200 rounded-xl text-sm font-medium hover:bg-gray-50 transition-all"
                  title="Exporter vers PDF"
                >
                  <FileText size={18} className="text-red-600" />
                  <span className="hidden sm:inline">PDF</span>
                </button>
                <button 
                  onClick={() => {
                    if (role === 'SRS' && isStationFrozen) return;
                    setShowAddModal(true);
                  }}
                  disabled={role === 'SRS' && isStationFrozen}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 bg-black text-white rounded-xl text-sm font-semibold hover:bg-gray-800 transition-all",
                    role === 'SRS' && isStationFrozen && "opacity-50 cursor-not-allowed"
                  )}
                >
                  <Plus size={18} />
                  Nouveau
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="overflow-x-auto">
                {activeTab === 'dotations' ? (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">SRS</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">Date</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">Matricule</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500 text-right">Dotation (dh)</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500 text-right">Consommé (dh)</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500 text-right">Restant (dh)</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">Observations</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {dotations.map((d) => (
                        <tr key={d.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-6 py-4 text-sm font-medium">{d.station_name}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{format(new Date(d.date), 'dd/MM/yyyy')}</td>
                          <td className="px-6 py-4 text-sm font-mono">{d.matricule}</td>
                          <td className="px-6 py-4 text-sm text-right font-semibold">{d.quantite_dotee.toLocaleString()}</td>
                          <td className="px-6 py-4 text-sm text-right text-red-500">-{d.quantite_consommee.toLocaleString()}</td>
                          <td className="px-6 py-4 text-sm text-right font-bold">{(d.quantite_dotee - d.quantite_consommee).toLocaleString()}</td>
                          <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">{d.observations}</td>
                          <td className="px-6 py-4 text-sm text-right">
                            <div className="flex justify-end gap-2">
                              <button 
                                onClick={() => {
                                  if (role === 'SRS' && isStationFrozen) return;
                                  setEditingItem(d);
                                  setShowAddModal(true);
                                }}
                                disabled={role === 'SRS' && isStationFrozen}
                                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-black transition-colors disabled:opacity-30"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button 
                                onClick={() => handleDelete(d.id)}
                                disabled={role === 'SRS' && isStationFrozen}
                                className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500 transition-colors disabled:opacity-30"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                      {dotations.length === 0 && (
                        <tr>
                          <td colSpan={7} className="px-6 py-12 text-center text-gray-400">Aucune donnée trouvée</td>
                        </tr>
                      )}
                    </tbody>
                    <tfoot className="bg-gray-50 font-bold">
                      <tr>
                        <td colSpan={3} className="px-6 py-4 text-right">TOTAL</td>
                        <td className="px-6 py-4 text-right">{dotations.reduce((acc, d) => acc + d.quantite_dotee, 0).toLocaleString()}</td>
                        <td className="px-6 py-4 text-right">{dotations.reduce((acc, d) => acc + d.quantite_consommee, 0).toLocaleString()}</td>
                        <td className="px-6 py-4 text-right">{(dotations.reduce((acc, d) => acc + d.quantite_dotee, 0) - dotations.reduce((acc, d) => acc + d.quantite_consommee, 0)).toLocaleString()}</td>
                        <td></td>
                      </tr>
                    </tfoot>
                  </table>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-gray-50 border-b border-gray-100">
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">SRS</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">Objet</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">Matricule</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">Chauffeur</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">Destination</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">Départ</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">Retour</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500 text-right">Distance (km)</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500 text-right">Conso (L/100)</th>
                        <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {missions.map((m) => (
                        <tr key={m.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="px-6 py-4 text-sm font-medium">{m.station_name}</td>
                          <td className="px-6 py-4 text-sm text-gray-600">{m.objet}</td>
                          <td className="px-6 py-4 text-sm font-mono">{m.matricule}</td>
                          <td className="px-6 py-4 text-sm">{m.chauffeur}</td>
                          <td className="px-6 py-4 text-sm">{m.destination}</td>
                          <td className="px-6 py-4 text-sm">{format(new Date(m.date_depart), 'dd/MM HH:mm')}</td>
                          <td className="px-6 py-4 text-sm">{format(new Date(m.date_retour), 'dd/MM HH:mm')}</td>
                          <td className="px-6 py-4 text-sm text-right font-semibold">{m.distance.toLocaleString()}</td>
                          <td className="px-6 py-4 text-sm text-right font-semibold text-blue-600">{m.consommation_moyenne.toFixed(2)}</td>
                          <td className="px-6 py-4 text-sm text-right">
                            <div className="flex justify-end gap-2">
                              <button 
                                onClick={() => {
                                  if (role === 'SRS' && isStationFrozen) return;
                                  setEditingItem(m);
                                  setShowAddModal(true);
                                }}
                                disabled={role === 'SRS' && isStationFrozen}
                                className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400 hover:text-black transition-colors disabled:opacity-30"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button 
                                onClick={() => handleDelete(m.id)}
                                disabled={role === 'SRS' && isStationFrozen}
                                className="p-1.5 hover:bg-red-50 rounded-lg text-gray-400 hover:text-red-500 transition-colors disabled:opacity-30"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'config' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold mb-4">Gestion des Chauffeurs</h3>
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const formData = new FormData(e.currentTarget);
                    const payload = {
                      name: formData.get('name'),
                      ppr: formData.get('ppr'),
                      telephone: formData.get('telephone'),
                      station_id: role === 'SSP' ? formData.get('station_id') : currentStationId
                    };
                    
                    const res = await fetch('/api/chauffeurs', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(payload)
                    });
                    if (res.ok) {
                      e.currentTarget.reset();
                      await fetchChauffeurs();
                      alert("Chauffeur ajouté avec succès");
                    } else {
                      const err = await res.json();
                      alert(err.error || "Erreur lors de l'ajout du chauffeur");
                    }
                  } catch (err) {
                    console.error("Chauffeur add error:", err);
                    alert("Erreur technique lors de l'ajout");
                  }
                }}
                className="space-y-3 mb-6"
              >
                <div className="grid grid-cols-2 gap-3">
                  <input name="name" required placeholder="Nom complet" className="col-span-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:outline-none" />
                  <input name="ppr" required placeholder="Matricule PPR" className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:outline-none" />
                  <input name="telephone" required placeholder="Téléphone" className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:outline-none" />
                  {role === 'SSP' && (
                    <select name="station_id" required className="col-span-2 bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:outline-none">
                      <option value="">Sélectionner une station</option>
                      {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                    </select>
                  )}
                </div>
                <button type="submit" className="w-full bg-black text-white px-4 py-2 rounded-xl font-bold hover:bg-gray-800 transition-all">Ajouter Chauffeur</button>
              </form>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {chauffeurs.map((c: any) => (
                  <div key={c.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <div>
                      <p className="font-bold text-sm">{c.name}</p>
                      <p className="text-[10px] text-gray-500 uppercase">PPR: {c.ppr} | Tél: {c.telephone}</p>
                      {role === 'SSP' && <p className="text-[10px] text-blue-600 font-bold">{stations.find(s => s.id === c.station_id)?.name}</p>}
                    </div>
                    <button 
                      onClick={async () => {
                        if (confirm(`Supprimer le chauffeur ${c.name} ?`)) {
                          await fetch(`/api/chauffeurs/${c.id}`, { method: 'DELETE' });
                          fetchChauffeurs();
                        }
                      }}
                      className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="text-lg font-bold mb-4">Gestion des Véhicules</h3>
              <form 
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    const formData = new FormData(e.currentTarget);
                    const payload = {
                      matricule: formData.get('matricule'),
                      station_id: role === 'SSP' ? formData.get('station_id') : currentStationId
                    };
                    
                    const res = await fetch('/api/vehicules', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(payload)
                    });
                    if (res.ok) {
                      e.currentTarget.reset();
                      await fetchVehicules();
                      alert("Véhicule ajouté avec succès");
                    } else {
                      const err = await res.json();
                      alert(err.error || "Erreur lors de l'ajout du véhicule");
                    }
                  } catch (err) {
                    console.error("Vehicule add error:", err);
                    alert("Erreur technique lors de l'ajout");
                  }
                }}
                className="space-y-3 mb-6"
              >
                <input name="matricule" required placeholder="Matricule du véhicule" className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:outline-none" />
                {role === 'SSP' && (
                  <select name="station_id" required className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-2 focus:outline-none">
                    <option value="">Sélectionner une station</option>
                    {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                )}
                <button type="submit" className="w-full bg-black text-white px-4 py-2 rounded-xl font-bold hover:bg-gray-800 transition-all">Ajouter Véhicule</button>
              </form>
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {vehicules.map((v: any) => (
                  <div key={v.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-xl border border-gray-100">
                    <div>
                      <p className="font-mono font-bold text-sm">{v.matricule}</p>
                      {role === 'SSP' && <p className="text-[10px] text-blue-600 font-bold">{stations.find(s => s.id === v.station_id)?.name}</p>}
                    </div>
                    <button 
                      onClick={async () => {
                        if (confirm(`Supprimer le véhicule ${v.matricule} ?`)) {
                          await fetch(`/api/vehicules/${v.id}`, { method: 'DELETE' });
                          fetchVehicules();
                        }
                      }}
                      className="text-red-500 hover:bg-red-50 p-2 rounded-lg transition-colors"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'admin' && role === 'SSP' && (
          <div className="max-w-4xl space-y-6">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="p-6 border-b border-gray-100 flex justify-between items-center">
                <div>
                  <h3 className="text-lg font-bold">Contrôle des accès SRS</h3>
                  <p className="text-sm text-gray-500">Geler ou dégeler les droits d'écriture pour chaque station régionale.</p>
                </div>
                <button 
                  onClick={fetchStations}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                  title="Actualiser"
                >
                  <Search size={18} className="text-gray-400" />
                </button>
              </div>
              <div className="divide-y divide-gray-100">
                {stations.length > 0 ? (
                  stations.map(s => (
                    <div key={s.id} className="p-6 flex items-center justify-between hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-4">
                        <div className={cn(
                          "w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300",
                          s.is_frozen ? "bg-red-50 text-red-500 shadow-inner" : "bg-green-50 text-green-500"
                        )}>
                          {s.is_frozen ? <Lock size={24} /> : <Unlock size={24} />}
                        </div>
                        <div>
                          <h4 className="font-bold text-black">{s.name}</h4>
                          <p className="text-xs text-gray-500 uppercase tracking-wider">ID: {s.id}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className={cn(
                            "text-xs font-bold uppercase tracking-tighter",
                            s.is_frozen ? "text-red-500" : "text-green-500"
                          )}>
                            Statut: {s.is_frozen ? "Gelé" : "Actif"}
                          </p>
                          <p className="text-[10px] text-gray-400">Dernière mise à jour: {format(new Date(), 'HH:mm')}</p>
                        </div>

                        {/* Professional Toggle Switch */}
                        <div className="flex items-center gap-4">
                          <button 
                            onClick={() => {
                              const newPass = prompt("Nouveau mot de passe pour " + s.name, "");
                              if (newPass) {
                                fetch(`/api/stations/${s.id}/update-password`, {
                                  method: 'POST',
                                  headers: { 'Content-Type': 'application/json' },
                                  body: JSON.stringify({ password: newPass })
                                }).then(res => {
                                  if (res.ok) alert("Mot de passe mis à jour");
                                });
                              }
                            }}
                            className="text-[10px] font-bold text-blue-600 hover:underline"
                          >
                            Modifier Password
                          </button>
                          <button 
                            onClick={() => toggleFreeze(s.id, s.is_frozen)}
                            className={cn(
                              "relative inline-flex h-7 w-12 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2",
                              s.is_frozen ? "bg-red-500" : "bg-black"
                            )}
                          >
                            <span
                              className={cn(
                                "inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-200 ease-in-out shadow-sm",
                                s.is_frozen ? "translate-x-6" : "translate-x-1"
                              )}
                            />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="p-12 text-center">
                    <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <AlertCircle size={32} className="text-gray-300" />
                    </div>
                    <p className="text-gray-500 font-medium">Aucune station trouvée dans la base de données.</p>
                    <button 
                      onClick={fetchStations}
                      className="mt-4 text-sm font-bold text-black underline underline-offset-4"
                    >
                      Réessayer le chargement
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Security Info Card */}
            <div className="bg-black text-white p-6 rounded-2xl shadow-xl flex items-start gap-4">
              <div className="p-3 bg-white/10 rounded-xl">
                <Settings size={24} />
              </div>
              <div>
                <h4 className="font-bold text-lg">Note de sécurité</h4>
                <p className="text-gray-400 text-sm mt-1">
                  Le gel d'une station empêche immédiatement toute nouvelle saisie de dotation ou de mission par les utilisateurs SRS. 
                  Les données existantes restent consultables mais non modifiables.
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-black text-white">
              <h3 className="text-xl font-bold">
                {editingItem ? (activeTab === 'dotations' ? "Modifier Dotation" : "Modifier Mission") : (activeTab === 'dotations' ? "Nouvelle Dotation" : "Nouvelle Mission")}
              </h3>
              <button onClick={() => { setShowAddModal(false); setEditingItem(null); }} className="hover:opacity-70">
                <Plus size={24} className="rotate-45" />
              </button>
            </div>
            <form 
              onSubmit={async (e) => {
                e.preventDefault();
                try {
                  const formData = new FormData(e.currentTarget);
                  const data = Object.fromEntries(formData.entries());
                  
                  const endpoint = activeTab === 'dotations' 
                    ? (editingItem ? `/api/dotations/${editingItem.id}` : '/api/dotations')
                    : (editingItem ? `/api/missions/${editingItem.id}` : '/api/missions');
                  
                  const payload = {
                    ...data,
                    station_id: role === 'SSP' ? data.station_id : currentStationId,
                    quantite_dotee: Number(data.quantite_dotee || 0),
                    quantite_consommee: Number(data.quantite_consommee || 0),
                    distance: Number(data.distance || 0),
                    consommation_moyenne: Number(data.consommation_moyenne || 0)
                  };

                  console.log("Submitting payload:", payload);

                  const res = await fetch(endpoint, {
                    method: editingItem ? 'PUT' : 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                  });

                  if (res.ok) {
                    setShowAddModal(false);
                    setEditingItem(null);
                    await fetchDotations();
                    await fetchMissions();
                    await fetchStats();
                    alert("Enregistrement réussi !");
                  } else {
                    const err = await res.json();
                    alert(err.error || "Une erreur est survenue lors de l'enregistrement");
                  }
                } catch (err) {
                  console.error("Submit error:", err);
                  alert("Erreur technique lors de l'envoi du formulaire");
                }
              }}
              className="p-6 grid grid-cols-2 gap-4"
            >
              {role === 'SSP' && (
                <div className="col-span-2 space-y-1">
                  <label className="text-xs font-bold uppercase text-gray-500">Station SRS</label>
                  <select name="station_id" required defaultValue={editingItem?.station_id} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-black/5">
                    {stations.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              )}

              {activeTab === 'dotations' ? (
                <>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Date</label>
                    <input type="date" name="date" required defaultValue={editingItem?.date} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Matricule</label>
                    <select name="matricule" required defaultValue={editingItem?.matricule} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none">
                      <option value="">Sélectionner un véhicule</option>
                      {vehicules.map(v => <option key={v.id} value={v.matricule}>{v.matricule}</option>)}
                    </select>
                    {vehicules.length === 0 && <p className="text-[10px] text-red-500">Aucun véhicule configuré (voir Paramétrage)</p>}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Quantité Dotée (dh)</label>
                    <input type="number" name="quantite_dotee" required defaultValue={editingItem?.quantite_dotee} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Quantité Consommée (dh)</label>
                    <input type="number" name="quantite_consommee" defaultValue={editingItem?.quantite_consommee || 0} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none" />
                  </div>
                  <div className="col-span-2 space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Observations</label>
                    <textarea name="observations" defaultValue={editingItem?.observations} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none h-24 resize-none"></textarea>
                  </div>
                </>
              ) : (
                <>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Date Mission</label>
                    <input type="date" name="date_mission" required defaultValue={editingItem?.date_mission} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Matricule</label>
                    <select name="matricule" required defaultValue={editingItem?.matricule} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none">
                      <option value="">Sélectionner un véhicule</option>
                      {vehicules.map(v => <option key={v.id} value={v.matricule}>{v.matricule}</option>)}
                    </select>
                    {vehicules.length === 0 && <p className="text-[10px] text-red-500">Aucun véhicule configuré</p>}
                  </div>
                  <div className="col-span-2 space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Objet de la mission</label>
                    <input type="text" name="objet" required defaultValue={editingItem?.objet} placeholder="Ex: Transport de matériel, Inspection..." className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none font-medium" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Chauffeur</label>
                    <select name="chauffeur" required defaultValue={editingItem?.chauffeur} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none">
                      <option value="">Sélectionner un chauffeur</option>
                      {chauffeurs.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                    {chauffeurs.length === 0 && <p className="text-[10px] text-red-500">Aucun chauffeur configuré</p>}
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Destination</label>
                    <input type="text" name="destination" required defaultValue={editingItem?.destination} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Distance (km)</label>
                    <input type="number" name="distance" required defaultValue={editingItem?.distance} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Départ</label>
                    <input type="datetime-local" name="date_depart" required defaultValue={editingItem?.date_depart} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Retour</label>
                    <input type="datetime-local" name="date_retour" required defaultValue={editingItem?.date_retour} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none" />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-bold uppercase text-gray-500">Conso. Moyenne (L/100)</label>
                    <input type="number" step="0.01" name="consommation_moyenne" required defaultValue={editingItem?.consommation_moyenne || 0} className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:outline-none" />
                  </div>
                </>
              )}

              <div className="col-span-2 pt-4">
                <button type="submit" className="w-full py-4 bg-black text-white rounded-xl font-bold hover:bg-gray-800 transition-all">
                  {editingItem ? "Mettre à jour" : "Enregistrer"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function NavItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all group relative overflow-hidden",
        active ? "bg-white text-black shadow-lg" : "text-gray-400 hover:text-white hover:bg-white/5"
      )}
    >
      {active && <div className="absolute left-0 top-0 bottom-0 w-1 bg-black" />}
      <span className={cn(active ? "text-black" : "text-gray-500 group-hover:text-white")}>{icon}</span>
      <span className="font-bold text-sm">{label}</span>
    </button>
  );
}

function StatCard({ title, value, icon, trend }: { title: string, value: string, icon: React.ReactNode, trend: string }) {
  const isPositive = trend.includes('%') && !trend.startsWith('-');
  const isNegative = trend.includes('%') && trend.startsWith('-');

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col gap-4 hover:shadow-md transition-all">
      <div className="flex justify-between items-start">
        <div className="w-12 h-12 bg-gray-50 rounded-xl flex items-center justify-center">
          {icon}
        </div>
        <span className={cn(
          "text-[10px] font-bold px-2 py-1 rounded-full uppercase tracking-wider",
          isPositive ? "bg-green-50 text-green-600" : 
          isNegative ? "bg-red-50 text-red-600" : 
          "bg-gray-50 text-gray-400"
        )}>
          {trend}
        </span>
      </div>
      <div>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{title}</p>
        <h4 className="text-2xl font-black text-black mt-1">{value}</h4>
      </div>
    </div>
  );
}
