import React, { useState, useEffect, useCallback } from 'react';
import { Header } from './components/Header.tsx';
import { Map3DContainer } from './components/Map3DContainer.tsx';
import { SearchSuggestions } from './components/SearchSuggestions.tsx';
import { UnitDetailModal } from './components/UnitDetailModal.tsx';
import { MapSearchLocation, UnidadMedica, UserCoordinates, GpsStatus } from './types.ts';
import { calcularDistanciaHaversineKm, formatearDistancia } from './data/unidadesMedicas.ts';
import { findStaticCluesNear, searchStaticClues } from './data/cluesStaticSearch.ts';

const normalizeEntity = (entity: string) => {
  const normalized = entity.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toUpperCase();
  const aliases: Record<string, string> = { HRAES: 'CHIAPAS', IMIEM: 'MEXICO' };
  return aliases[normalized] ?? normalized;
};

interface StaticCluesFilters {
  entidades: string[];
  municipiosPorEntidad: Record<string, string[]>;
}

let staticCluesFiltersPromise: Promise<StaticCluesFilters> | null = null;

function loadStaticCluesFilters(): Promise<StaticCluesFilters> {
  if (!staticCluesFiltersPromise) {
    staticCluesFiltersPromise = fetch(`${import.meta.env.BASE_URL}data/clues-filters.json`)
      .then((response) => {
        if (!response.ok) throw new Error(`No se pudieron cargar los filtros estáticos (${response.status}).`);
        return response.json() as Promise<StaticCluesFilters>;
      })
      .catch((error: unknown) => {
        staticCluesFiltersPromise = null;
        throw error;
      });
  }
  return staticCluesFiltersPromise;
}

export default function App() {
  const [searchTerm, setSearchTerm] = useState('');

  const [unidades, setUnidades] = useState<UnidadMedica[]>([]);
  const [entidades, setEntidades] = useState<string[]>([]);
  const [entidadesSeleccionadas, setEntidadesSeleccionadas] = useState<string[]>([]);
  const [municipios, setMunicipios] = useState<string[]>([]);
  const [municipiosSeleccionados, setMunicipiosSeleccionados] = useState<string[]>([]);
  const [selectedUnit, setSelectedUnit] = useState<UnidadMedica | null>(null);
  const [detailModalUnit, setDetailModalUnit] = useState<UnidadMedica | null>(null);
  const [searchLocation, setSearchLocation] = useState<MapSearchLocation | null>(null);

  const [userLocation, setUserLocation] = useState<UserCoordinates | null>(null);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>('idle');
  const [isLocating, setIsLocating] = useState(false);

  const [activeTab, setActiveTab] = useState<'todos' | 'cercanas'>('todos');
  const [isLoading, setIsLoading] = useState(false);
  const [globeIntroComplete, setGlobeIntroComplete] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${import.meta.env.BASE_URL}api/clues/entidades`)
      .then((response) => {
        if (!response.ok) throw new Error('No se pudo cargar la lista de entidades.');
        return response.json();
      })
      .then((data: { entidades?: string[] }) => {
        if (active) setEntidades(data.entidades ?? []);
      })
      .catch(async (error: unknown) => {
        console.error('Error cargando entidades desde API:', error);
        try {
          const filters = await loadStaticCluesFilters();
          if (active) setEntidades(filters.entidades);
        } catch (staticError) {
          console.error('Error cargando entidades estáticas:', staticError);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (entidadesSeleccionadas.length === 0) {
      setMunicipios([]);
      setMunicipiosSeleccionados([]);
      return () => {
        active = false;
      };
    }

    const params = new URLSearchParams();
    entidadesSeleccionadas.forEach((entidad) => params.append('entidad', entidad));
    fetch(`${import.meta.env.BASE_URL}api/clues/municipios?${params.toString()}`)
      .then((response) => {
        if (!response.ok) throw new Error('No se pudo cargar la lista de municipios.');
        return response.json();
      })
      .then((data: { municipios?: string[] }) => {
        if (active) setMunicipios(data.municipios ?? []);
      })
      .catch(async (error: unknown) => {
        console.error('Error cargando municipios:', error);
        try {
          const filters = await loadStaticCluesFilters();
          const selectedEntities = new Set(entidadesSeleccionadas.map(normalizeEntity));
          const availableMunicipalities = Object.entries(filters.municipiosPorEntidad)
            .filter(([entidad]) => selectedEntities.has(normalizeEntity(entidad)))
            .flatMap(([, available]) => available);
          if (active) {
            setMunicipios(Array.from(new Set(availableMunicipalities)).sort((first, second) => first.localeCompare(second, 'es-MX')));
          }
        } catch (staticError) {
          console.error('Error cargando municipios estáticos:', staticError);
          if (active) setMunicipios([]);
        }
      });

    return () => {
      active = false;
    };
  }, [entidadesSeleccionadas]);

  const handleEntitiesChange = useCallback((nextEntities: string[]) => {
    setEntidadesSeleccionadas(nextEntities);
    setMunicipiosSeleccionados([]);
  }, []);

  useEffect(() => {
    if (!selectedUnit) return;
    const matchesEntity = entidadesSeleccionadas.length === 0 || entidadesSeleccionadas.some(
      (entidad) => normalizeEntity(entidad) === normalizeEntity(selectedUnit.entidad)
    );
    const matchesMunicipality = municipiosSeleccionados.length === 0 || municipiosSeleccionados.some(
      (municipio) => normalizeEntity(municipio) === normalizeEntity(selectedUnit.municipio)
    );
    if (!matchesEntity || !matchesMunicipality) {
      setSelectedUnit(null);
      setDetailModalUnit(null);
    }
  }, [entidadesSeleccionadas, municipiosSeleccionados, selectedUnit]);

  const handleSelectUnit = useCallback((unidad: UnidadMedica) => {
    setSelectedUnit(unidad);
  }, []);

  const handleClearSelection = useCallback(() => {
    setSelectedUnit(null);
    setDetailModalUnit(null);
  }, []);

  const handleSetActiveTab = useCallback((tab: 'todos' | 'cercanas') => {
    setActiveTab(tab);
    handleClearSelection();
  }, [handleClearSelection]);

  const handleOpenUnitDetails = useCallback((unidad: UnidadMedica) => {
    setSelectedUnit(unidad);
    setDetailModalUnit(unidad);
  }, []);

  const handleGlobeIntroComplete = useCallback(() => {
    setGlobeIntroComplete(true);
  }, []);

  const handleSearchChange = useCallback((value: string) => {
    setSearchTerm(value);
    if (!value.trim()) setSearchLocation(null);
  }, []);

  // Función principal para consultar unidades del backend
  const fetchUnidades = useCallback(async () => {
    if (activeTab === 'todos' && !searchTerm.trim()) {
      setUnidades([]);
      setSearchLocation(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      if (activeTab === 'cercanas' && userLocation) {
        const params = new URLSearchParams({
          latitud: userLocation.latitud.toString(),
          longitud: userLocation.longitud.toString(),
          limite: '30'
        });
        entidadesSeleccionadas.forEach((entidad) => params.append('entidad', entidad));
        municipiosSeleccionados.forEach((municipio) => params.append('municipio', municipio));
        let list: UnidadMedica[];
        try {
          const res = await fetch(`${import.meta.env.BASE_URL}api/unidades/cercanas?${params.toString()}`);
          if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
            throw new Error('La API de proximidad no está disponible.');
          }
          const data = await res.json();
          list = data.unidades || [];
        } catch {
          list = await findStaticCluesNear(userLocation, 30);
        }

        // Si hay búsqueda por texto adicional en modo cercanía, filtrar
        if (searchTerm.trim()) {
          const q = searchTerm.trim().toLowerCase();
          list = list.filter(
            (u: UnidadMedica) =>
              u.clues.toLowerCase().includes(q) ||
              u.nombre_unidad.toLowerCase().includes(q) ||
              u.direccion.toLowerCase().includes(q)
          );
        }

        if (entidadesSeleccionadas.length > 0) {
          list = list.filter((unidad) => entidadesSeleccionadas.some(
            (entidad) => normalizeEntity(entidad) === normalizeEntity(unidad.entidad)
          ));
        }
        if (municipiosSeleccionados.length > 0) {
          list = list.filter((unidad) => municipiosSeleccionados.some(
            (municipio) => normalizeEntity(municipio) === normalizeEntity(unidad.municipio)
          ));
        }

        setUnidades(list);
      } else {
        const params = new URLSearchParams({ buscar: searchTerm.trim(), limit: '10' });
        entidadesSeleccionadas.forEach((entidad) => params.append('entidad', entidad));
        municipiosSeleccionados.forEach((municipio) => params.append('municipio', municipio));
        let data: { unidades: UnidadMedica[]; origen: MapSearchLocation | null };
        try {
          const res = await fetch(`${import.meta.env.BASE_URL}api/clues/busqueda?${params.toString()}`);
          if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
            throw new Error('La API de búsqueda no está disponible.');
          }
          data = await res.json();
        } catch {
          data = await searchStaticClues(searchTerm.trim(), {
            entidades: entidadesSeleccionadas,
            municipios: municipiosSeleccionados
          });
        }
        let list = data.unidades || [];
        if (entidadesSeleccionadas.length > 0) {
          list = list.filter((unidad) => entidadesSeleccionadas.some(
            (entidad) => normalizeEntity(entidad) === normalizeEntity(unidad.entidad)
          ));
        }
        if (municipiosSeleccionados.length > 0) {
          list = list.filter((unidad) => municipiosSeleccionados.some(
            (municipio) => normalizeEntity(municipio) === normalizeEntity(unidad.municipio)
          ));
        }
        setSearchLocation(data.origen ?? null);

        // Si el usuario tiene ubicación obtenida, adjuntarle distancia calculada
        if (userLocation) {
          list = list.map((u: UnidadMedica) => {
            if (u.latitud !== null && u.longitud !== null) {
              const dist = calcularDistanciaHaversineKm(
                userLocation.latitud,
                userLocation.longitud,
                u.latitud,
                u.longitud
              );
              return {
                ...u,
                distanciaKm: Number(dist.toFixed(2)),
                distanciaFormateada: formatearDistancia(dist)
              };
            }
            return u;
          });
        }

        setUnidades(list);
      }
    } catch (err) {
      console.error('Error obteniendo unidades:', err);
    } finally {
      setIsLoading(false);
    }
  }, [activeTab, userLocation, searchTerm, entidadesSeleccionadas, municipiosSeleccionados]);

  // Actualizar resultados al cambiar filtros o modo con debounce
  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUnidades();
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchUnidades]);

  // Manejador de Geolocalización GPS del Usuario
  const handleLocateUser = () => {
    if (!navigator.geolocation) {
      setGpsStatus('no_disponible');
      return;
    }

    setIsLocating(true);
    setGpsStatus('solicitando');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coords: UserCoordinates = {
          latitud: position.coords.latitude,
          longitud: position.coords.longitude,
          precision: position.coords.accuracy,
          timestamp: position.timestamp
        };
        setUserLocation(coords);
        setGpsStatus('obtenido');
        setIsLocating(false);
        handleSetActiveTab('cercanas');
      },
      (error) => {
        setIsLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setGpsStatus('denegado');
        } else if (error.code === error.TIMEOUT) {
          setGpsStatus('timeout');
        } else {
          setGpsStatus('no_disponible');
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 60000
      }
    );
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-stone-100">
      {/* 1. Header Institucional (Top Bar Contract) */}
      <Header
        onLocateUser={handleLocateUser}
        isLocating={isLocating}
        activeTab={activeTab}
        setActiveTab={handleSetActiveTab}
        hasUserLocation={!!userLocation}
        startGlobeIntro={!globeIntroComplete}
        onGlobeIntroComplete={handleGlobeIntroComplete}
      />

      <main className="relative flex-1 overflow-hidden">
        {globeIntroComplete && <>
          <Map3DContainer
            unidades={unidades}
            entidadesSeleccionadas={entidadesSeleccionadas}
            municipiosSeleccionados={municipiosSeleccionados}
            selectedUnit={selectedUnit}
            onClearSelection={handleClearSelection}
            onSelectUnit={handleOpenUnitDetails}
            onSelectMapUnit={handleSelectUnit}
            searchLocation={searchLocation}
            userLocation={userLocation}
            onLocateUser={handleLocateUser}
            isLocating={isLocating}
          />

          <div className="absolute left-4 right-4 top-4 z-30 sm:left-6 sm:right-auto sm:w-[min(420px,calc(100%-3rem))]">
            <SearchSuggestions
              searchTerm={searchTerm}
              onSearchChange={handleSearchChange}
              unidades={unidades}
              isLoading={isLoading}
              searchLocation={searchLocation}
              onSelectUnit={handleSelectUnit}
              entidades={entidades}
              entidadesSeleccionadas={entidadesSeleccionadas}
              onEntidadesChange={handleEntitiesChange}
              municipios={municipios}
              municipiosSeleccionados={municipiosSeleccionados}
              onMunicipiosChange={setMunicipiosSeleccionados}
            />
          </div>
        </>}
      </main>

      {/* 3. Ficha Técnica / Modal de Detalle */}
      {detailModalUnit && (
        <UnitDetailModal
          unidad={detailModalUnit}
          onClose={handleClearSelection}
          onLocateOnMap={(unidad) => {
            setSelectedUnit(unidad);
          }}
          userLocation={userLocation}
        />
      )}
    </div>
  );
}
