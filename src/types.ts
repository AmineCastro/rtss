export interface Station {
  id: string;
  name: string;
  is_frozen: number;
}

export interface Dotation {
  id: number;
  station_id: string;
  station_name?: string;
  date: string;
  matricule: string;
  quantite_dotee: number;
  quantite_consommee: number;
  observations: string;
}

export interface Mission {
  id: number;
  station_id: string;
  station_name?: string;
  date_mission: string;
  objet: string;
  matricule: string;
  consommation_moyenne: number;
  chauffeur: string;
  destination: string;
  date_depart: string;
  date_retour: string;
  distance: number;
  observations: string;
}

export interface Stats {
  totalDotations: number;
  totalConsomme: number;
  stationStats: {
    name: string;
    dotee: number;
    consommee: number;
  }[];
  monthlyTrends: {
    month: string;
    consommee: number;
  }[];
  topVehicles: {
    matricule: string;
    total: number;
  }[];
  missionStats: {
    total_missions: number;
    total_distance: number;
    avg_conso: number;
  };
}

export type UserRole = 'SSP' | 'SRS';

export interface Chauffeur {
  id: number;
  name: string;
  station_id: string;
  ppr: string;
  telephone: string;
}

export interface Vehicule {
  id: number;
  matricule: string;
  station_id: string;
}
