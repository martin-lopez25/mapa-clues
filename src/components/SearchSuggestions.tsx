import React, { useEffect, useRef, useState } from 'react';
import { Check, Search, X } from 'lucide-react';
import type { MapSearchLocation, UnidadMedica } from '../types.ts';

interface SearchSuggestionsProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  unidades: UnidadMedica[];
  isLoading: boolean;
  searchLocation: MapSearchLocation | null;
  onSelectUnit: (unidad: UnidadMedica) => void;
  entidades: string[];
  entidadesSeleccionadas: string[];
  onEntidadesChange: (entidades: string[]) => void;
  municipios: string[];
  municipiosSeleccionados: string[];
  onMunicipiosChange: (municipios: string[]) => void;
}

const LEVEL_COLORS: Record<string, string> = {
  'PRIMER NIVEL': '#16A34A',
  'SEGUNDO NIVEL': '#F59E0B',
  'TERCER NIVEL': '#DC2626',
  'NO APLICA': '#6B7280'
};

const formatEntityName = (entity: string) => {
  if (entity === 'MEXICO') return 'Estado de México';
  if (entity === 'CIUDAD DE MEXICO') return 'Ciudad de México';
  const lowercaseWords = new Set(['de', 'del', 'la', 'las', 'los', 'y']);
  return entity.toLocaleLowerCase('es-MX').split(' ').map((word, index) =>
    index > 0 && lowercaseWords.has(word) ? word : `${word.charAt(0).toLocaleUpperCase('es-MX')}${word.slice(1)}`
  ).join(' ');
};

const normalizeOptionSearch = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

export const SearchSuggestions: React.FC<SearchSuggestionsProps> = ({
  searchTerm,
  onSearchChange,
  unidades,
  isLoading,
  searchLocation,
  onSelectUnit,
  entidades,
  entidadesSeleccionadas,
  onEntidadesChange,
  municipios,
  municipiosSeleccionados,
  onMunicipiosChange
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isEntityMenuOpen, setIsEntityMenuOpen] = useState(false);
  const [isMunicipalityMenuOpen, setIsMunicipalityMenuOpen] = useState(false);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const [isEntityExpanded, setIsEntityExpanded] = useState(false);
  const [isMunicipalityExpanded, setIsMunicipalityExpanded] = useState(false);
  const [entitySearch, setEntitySearch] = useState('');
  const [municipalitySearch, setMunicipalitySearch] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const entityInputRef = useRef<HTMLInputElement>(null);
  const municipalityInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
        event.preventDefault();
        setIsSearchExpanded(true);
        setIsOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isSearchExpanded) inputRef.current?.focus();
  }, [isSearchExpanded]);

  useEffect(() => {
    if (isEntityExpanded) entityInputRef.current?.focus();
  }, [isEntityExpanded]);

  useEffect(() => {
    if (isMunicipalityExpanded) municipalityInputRef.current?.focus();
  }, [isMunicipalityExpanded]);

  const showSuggestions = isSearchExpanded && isOpen && Boolean(searchTerm.trim());
  const normalizedEntitySearch = normalizeOptionSearch(entitySearch);
  const filteredEntities = entidades
    .filter((entidad) =>
      normalizeOptionSearch(entidad).startsWith(normalizedEntitySearch) ||
      normalizeOptionSearch(formatEntityName(entidad)).startsWith(normalizedEntitySearch)
    );
  const filteredMunicipalities = municipios
    .filter((municipio) => normalizeOptionSearch(formatEntityName(municipio)).startsWith(normalizeOptionSearch(municipalitySearch)));

  return (
    <div className="relative w-full text-stone-100">
      {isSearchExpanded ? (
        <div className="flex h-12 items-center gap-3 rounded-xl border border-white/15 bg-[#071512]/95 px-4 shadow-2xl backdrop-blur-xl focus-within:border-emerald-400/70">
          <Search className="h-4 w-4 shrink-0 text-emerald-300" />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-label="Buscar unidades médicas"
            aria-expanded={showSuggestions}
            value={searchTerm}
            onFocus={() => setIsOpen(true)}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Buscar CLUES, unidad o localidad"
            className="min-w-0 flex-1 bg-transparent text-sm text-white outline-none placeholder:text-stone-400"
          />
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              setIsOpen(false);
              setIsSearchExpanded(false);
            }}
            aria-label="Cerrar búsqueda de unidades"
            className="rounded p-1 text-stone-400 transition-colors hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          aria-label="Abrir búsqueda de unidades"
          onClick={() => {
            setIsSearchExpanded(true);
            setIsOpen(true);
          }}
          className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#071512]/95 text-emerald-300 shadow-lg backdrop-blur-xl transition-colors hover:border-emerald-400/70 hover:text-white"
        >
          <Search className="h-4 w-4" />
        </button>
      )}

      <div className="relative mt-2">
        {isEntityExpanded ? (
          <div className="flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#071512]/95 px-3 shadow-lg backdrop-blur-xl focus-within:border-emerald-400/70">
            <Search className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
            <input
              ref={entityInputRef}
              type="search"
              role="combobox"
              aria-label="Buscar entidad"
              aria-expanded={isEntityMenuOpen}
              value={entitySearch}
              onFocus={() => setIsEntityMenuOpen(Boolean(entitySearch.trim()))}
              onBlur={() => window.setTimeout(() => setIsEntityMenuOpen(false), 120)}
              onChange={(event) => {
                setEntitySearch(event.target.value);
                setIsEntityMenuOpen(Boolean(event.target.value.trim()));
              }}
              placeholder="Buscar entidad"
              className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-stone-400"
            />
            <button type="button" aria-label="Cerrar búsqueda de entidad" onClick={() => {
              setEntitySearch('');
              setIsEntityMenuOpen(false);
              setIsEntityExpanded(false);
            }} className="text-stone-400 hover:text-white">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button type="button" aria-label="Abrir búsqueda de entidad" onClick={() => {
            setIsEntityExpanded(true);
            setIsEntityMenuOpen(false);
          }} className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#071512]/95 text-emerald-300 shadow-lg backdrop-blur-xl transition-colors hover:border-emerald-400/70 hover:text-white">
            <Search className="h-3.5 w-3.5" />
          </button>
        )}

        {isEntityMenuOpen && entitySearch.trim() && (
          <div className="absolute left-0 right-0 top-11 z-40 max-h-64 overflow-y-auto rounded-lg border border-white/15 bg-[#071512]/98 py-1 shadow-2xl backdrop-blur-xl">
            {filteredEntities.length === 0 ? (
              <p className="px-3 py-2 text-xs text-stone-400">No hay coincidencia.</p>
            ) : filteredEntities.map((entidad) => {
              const selected = entidadesSeleccionadas.includes(entidad);
              return (
                <button
                  key={entidad}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onEntidadesChange(
                      selected
                        ? entidadesSeleccionadas.filter((item) => item !== entidad)
                        : [...entidadesSeleccionadas, entidad]
                    );
                    setEntitySearch('');
                    setIsEntityMenuOpen(false);
                    setIsEntityExpanded(false);
                  }}
                  className="flex w-full items-center justify-between px-3 py-2 text-left text-xs text-stone-200 hover:bg-white/8"
                >
                  <span>{formatEntityName(entidad)}</span>
                  {selected && <Check className="h-3.5 w-3.5 text-emerald-300" />}
                </button>
              );
            })}
          </div>
        )}
        {entidadesSeleccionadas.length > 0 && (
          <div className="mt-1 flex items-center justify-between gap-2 px-1 text-[11px] text-stone-400">
            <span className="truncate">{entidadesSeleccionadas.map(formatEntityName).join(', ')}</span>
            <button type="button" onClick={() => onEntidadesChange([])} className="shrink-0 text-emerald-300 hover:text-white">Limpiar</button>
          </div>
        )}
      </div>

      {entidadesSeleccionadas.length > 0 && (
        <div className="relative mt-2">
          {isMunicipalityExpanded ? (
            <div className="flex h-10 items-center gap-2 rounded-lg border border-white/15 bg-[#071512]/95 px-3 shadow-lg backdrop-blur-xl focus-within:border-emerald-400/70">
              <Search className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <input
                ref={municipalityInputRef}
                type="search"
                role="combobox"
                aria-label="Buscar municipio"
                aria-expanded={isMunicipalityMenuOpen}
                value={municipalitySearch}
                onFocus={() => setIsMunicipalityMenuOpen(Boolean(municipalitySearch.trim()))}
                onBlur={() => window.setTimeout(() => setIsMunicipalityMenuOpen(false), 120)}
                onChange={(event) => {
                  setMunicipalitySearch(event.target.value);
                  setIsMunicipalityMenuOpen(Boolean(event.target.value.trim()));
                }}
                placeholder="Buscar municipio"
                className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-stone-400"
              />
              <button type="button" aria-label="Cerrar búsqueda de municipio" onClick={() => {
                setMunicipalitySearch('');
                setIsMunicipalityMenuOpen(false);
                setIsMunicipalityExpanded(false);
              }} className="text-stone-400 hover:text-white">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button type="button" aria-label="Abrir búsqueda de municipio" onClick={() => {
              setIsMunicipalityExpanded(true);
              setIsMunicipalityMenuOpen(false);
            }} className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-[#071512]/95 text-emerald-300 shadow-lg backdrop-blur-xl transition-colors hover:border-emerald-400/70 hover:text-white">
              <Search className="h-3.5 w-3.5" />
            </button>
          )}

          {isMunicipalityMenuOpen && municipalitySearch.trim() && (
            <div className="absolute left-0 right-0 top-11 z-40 max-h-64 overflow-y-auto rounded-lg border border-white/15 bg-[#071512]/98 py-1 shadow-2xl backdrop-blur-xl">
              {filteredMunicipalities.length === 0 ? (
                <p className="px-3 py-2 text-xs text-stone-400">No hay coincidencia.</p>
              ) : filteredMunicipalities.map((municipio) => {
                const selected = municipiosSeleccionados.includes(municipio);
                return (
                  <button
                    key={municipio}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => {
                      onMunicipiosChange(
                        selected
                          ? municipiosSeleccionados.filter((item) => item !== municipio)
                          : [...municipiosSeleccionados, municipio]
                      );
                      setMunicipalitySearch('');
                      setIsMunicipalityMenuOpen(false);
                      setIsMunicipalityExpanded(false);
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-xs text-stone-200 hover:bg-white/8"
                  >
                    <span>{formatEntityName(municipio)}</span>
                    {selected && <Check className="h-3.5 w-3.5 text-emerald-300" />}
                  </button>
                );
              })}
            </div>
          )}
          {municipiosSeleccionados.length > 0 && (
            <div className="mt-1 flex items-center justify-between gap-2 px-1 text-[11px] text-stone-400">
              <span className="truncate">{municipiosSeleccionados.map(formatEntityName).join(', ')}</span>
              <button type="button" onClick={() => onMunicipiosChange([])} className="shrink-0 text-emerald-300 hover:text-white">Limpiar</button>
            </div>
          )}
        </div>
      )}

      {showSuggestions && (
        <div className="absolute left-0 right-0 top-full z-30 mt-2 max-h-[min(55vh,440px)] overflow-y-auto rounded-xl border border-white/10 bg-[#071512]/97 py-1 shadow-2xl backdrop-blur-xl">
          {searchLocation && (
            <div className="border-b border-white/10 px-4 py-2 text-xs text-cyan-200">
              CLUES cercanas a <strong className="font-semibold text-white">{searchLocation.nombre}</strong>
              <span className="ml-1 text-stone-400">· {searchLocation.radioKm} km</span>
            </div>
          )}
          {isLoading ? (
            <p className="px-4 py-3 text-sm text-stone-400">Buscando unidades...</p>
          ) : unidades.length === 0 ? (
            <p className="px-4 py-3 text-sm text-stone-400">Sin coincidencias</p>
          ) : (
            unidades.slice(0, 10).map((unidad) => {
              const color = LEVEL_COLORS[unidad.nivel_atencion.toUpperCase()] ?? '#6B7280';
              const displayName = unidad.nombre_comercial?.trim() || unidad.nombre_unidad;
              const location = [
                unidad.codigo_postal && `C.P. ${unidad.codigo_postal}`,
                unidad.direccion,
                unidad.municipio,
                unidad.entidad
              ].filter(Boolean).join(', ');
              return (
                <button
                  type="button"
                  key={unidad.clues}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    setIsOpen(false);
                    onSelectUnit(unidad);
                  }}
                  className="flex w-full items-start gap-3 px-4 py-2.5 text-left transition-colors hover:bg-white/8 focus:bg-white/8 focus:outline-none"
                >
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-white">{displayName}</span>
                    <span className="mt-0.5 block truncate text-xs text-stone-400">
                      {unidad.clues} · {location}
                    </span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};