import React, { useState, useEffect, useMemo } from 'react';
import { Search, Sparkles, AlertCircle, ShieldAlert, CheckCircle2, Filter } from 'lucide-react';
import { PokemonBaseData } from '../types/pokemon';
import { fetchPokemonData } from '../utils/apiFetcher';
import { NATIONAL_POKEDEX_INDEX, NationalPokedexEntry } from '../data/nationalPokedex';
import { TYPE_COLORS, TYPE_NAMES_PT } from '../data/typeChart';
import { soundEngine } from '../utils/soundEngine';
import { useSpriteStyle, getPokemonDisplaySprite, getPokemonFallbackSprite } from '../utils/spriteStyle';

interface StarterSelectModalProps {
  onSelectStarter: (pokemonData: PokemonBaseData) => void;
}

// Official canon starters (1st Stage) of Gens 1-9 + Pikachu
const OFFICIAL_STARTERS_AND_PIKACHU_IDS = new Set([
  // Gen 1
  1, 4, 7, 25,
  // Gen 2
  152, 155, 158,
  // Gen 3
  252, 255, 258,
  // Gen 4
  387, 390, 393,
  // Gen 5
  495, 498, 501,
  // Gen 6
  650, 653, 656,
  // Gen 7
  722, 725, 728,
  // Gen 8
  810, 813, 816,
  // Gen 9
  906, 909, 912,
]);

export const StarterSelectModal: React.FC<StarterSelectModalProps> = ({ onSelectStarter }) => {
  const { spriteStyle } = useSpriteStyle();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedGen, setSelectedGen] = useState<number | 'all'>('all');
  const [selectedStarter, setSelectedStarter] = useState<PokemonBaseData | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Eligible starters: Only canon starters in their 1st stage + Pikachu
  const stage1Species = useMemo(() => {
    return NATIONAL_POKEDEX_INDEX.filter((entry) => OFFICIAL_STARTERS_AND_PIKACHU_IDS.has(entry.id));
  }, []);

  const filteredSpecies = useMemo(() => {
    return stage1Species.filter((entry) => {
      const matchGen = selectedGen === 'all' || entry.gen === selectedGen;
      const matchSearch =
        !searchTerm.trim() ||
        entry.displayName.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
        entry.name.toLowerCase().includes(searchTerm.toLowerCase().trim()) ||
        String(entry.id) === searchTerm.trim();
      return matchGen && matchSearch;
    });
  }, [stage1Species, selectedGen, searchTerm]);

  // Load initial selection (Bulbasaur #1 or first available)
  useEffect(() => {
    const loadInitial = async () => {
      setLoading(true);
      const data = await fetchPokemonData(1);
      if (data) setSelectedStarter(data);
      setLoading(false);
    };
    loadInitial();
  }, []);

  const handleSelectSpecies = async (entry: NationalPokedexEntry) => {
    soundEngine.playClick();
    setLoading(true);
    setErrorMessage(null);
    const data = await fetchPokemonData(entry.id);
    setLoading(false);
    if (data) {
      setSelectedStarter(data);
    } else {
      setErrorMessage(`Erro ao carregar dados de ${entry.displayName}. Tente novamente.`);
    }
  };

  const handleConfirmSelect = () => {
    if (selectedStarter) {
      soundEngine.playLevelUp();
      onSelectStarter(selectedStarter);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex items-center justify-center p-2 sm:p-4 overscroll-contain">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-5xl w-full p-3 sm:p-6 shadow-2xl flex flex-col max-h-[94dvh] sm:max-h-[92vh] overflow-hidden text-slate-100">
        
        {/* Header */}
        <div className="text-center mb-2 sm:mb-4 shrink-0">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 sm:py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] sm:text-xs font-semibold uppercase tracking-wider mb-1">
            <Sparkles className="w-3 h-3 sm:w-3.5 sm:h-3.5" /> Iniciais Oficiais (Gens 1 a 9 + Pikachu)
          </div>
          <h1 className="text-lg sm:text-3xl font-extrabold text-white tracking-tight">
            Selecione seu Pokémon Inicial
          </h1>
          <p className="text-slate-400 text-[11px] sm:text-xs mt-0.5 hidden sm:block">
            Escolha entre os <span className="text-emerald-400 font-bold">28 Iniciais Canônicos</span> de todas as gerações no 1º estágio ou o lendário <span className="text-yellow-400 font-bold">Pikachu</span>!
          </p>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row gap-1.5 sm:gap-2 mb-2 sm:mb-4 shrink-0">
          <div className="relative flex-1 items-center">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Pesquise por nome ou ID..."
              className="w-full bg-slate-800/80 border border-slate-700 rounded-xl pl-9 pr-3 py-1.5 sm:py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 transition-all"
            />
          </div>

          {/* Gen Selector */}
          <div className="flex gap-1 overflow-x-auto custom-scrollbar pb-0.5">
            {['all', 1, 2, 3, 4, 5, 6, 7, 8, 9].map((gen) => (
              <button
                key={String(gen)}
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedGen(gen as any);
                }}
                className={`px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-xs font-bold whitespace-nowrap transition-all ${
                  selectedGen === gen
                    ? 'bg-emerald-500 text-slate-950 shadow-md'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700 border border-slate-700/60'
                }`}
              >
                {gen === 'all' ? 'Todas' : `Gen ${gen}`}
              </button>
            ))}
          </div>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mb-2 p-2.5 bg-red-950/60 border border-red-800/60 rounded-xl flex items-center gap-2 text-red-300 text-xs animate-shake shrink-0">
            <ShieldAlert className="w-4 h-4 shrink-0 text-red-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Mobile Compact Preview Banner (always visible on small screens!) */}
        {selectedStarter && (
          <div className="md:hidden mb-2 p-2.5 bg-slate-800/80 border border-emerald-500/40 rounded-xl flex items-center gap-3 shrink-0">
            <div className="relative w-14 h-14 flex items-center justify-center bg-slate-900/80 rounded-xl border border-slate-700 shrink-0">
              <img
                src={getPokemonDisplaySprite(selectedStarter, 'artwork', spriteStyle)}
                alt={selectedStarter.displayName}
                data-pokemon-sprite="true"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const target = e.currentTarget as HTMLImageElement;
                  const fallback = getPokemonFallbackSprite(selectedStarter, 'artwork', spriteStyle);
                  if (fallback && target.src !== fallback) {
                    target.src = fallback;
                  }
                }}
                className="w-12 h-12 object-contain"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="text-sm font-black text-white capitalize truncate">{selectedStarter.displayName}</h2>
                <span className="text-[10px] font-mono text-slate-400">#{String(selectedStarter.id).padStart(4, '0')}</span>
              </div>
              <div className="flex gap-1 mt-0.5 flex-wrap">
                {selectedStarter.types.map((type) => (
                  <span
                    key={type}
                    className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase ${TYPE_COLORS[type].bg} ${TYPE_COLORS[type].text}`}
                  >
                    {TYPE_NAMES_PT[type]}
                  </span>
                ))}
              </div>
              <div className="text-[10px] font-mono text-slate-400 mt-1 flex gap-2 flex-wrap">
                <span>HP {selectedStarter.baseStats.hp}</span>
                <span>ATK {selectedStarter.baseStats.atk}</span>
                <span>DEF {selectedStarter.baseStats.def}</span>
                <span>VEL {selectedStarter.baseStats.spd}</span>
              </div>
            </div>
          </div>
        )}

        {/* Grid & Desktop Preview */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-5 overflow-hidden flex-1 min-h-0">
          
          {/* Starters Grid */}
          <div className="md:col-span-7 overflow-y-auto overscroll-contain pr-1 sm:pr-2 custom-scrollbar space-y-2 min-h-0 h-full">
            <div className="text-[11px] sm:text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5 flex justify-between sticky top-0 bg-slate-900 py-0.5 z-10">
              <span>Opções Disponíveis ({filteredSpecies.length})</span>
              {loading && <span className="text-emerald-400 animate-pulse">Carregando...</span>}
            </div>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pb-2">
              {filteredSpecies.slice(0, 150).map((pkmn) => {
                const isSelected = selectedStarter?.id === pkmn.id;
                return (
                  <button
                    key={pkmn.id}
                    onClick={() => handleSelectSpecies(pkmn)}
                    className={`relative p-2 sm:p-2.5 rounded-xl border text-left transition-all flex flex-col items-center justify-between group ${
                      isSelected
                        ? 'bg-slate-800 border-emerald-500 ring-2 ring-emerald-500/30 shadow-lg scale-[1.02]'
                        : 'bg-slate-800/40 border-slate-700/60 hover:bg-slate-800/80 hover:border-slate-600'
                    }`}
                  >
                    <div className="text-[9px] sm:text-[10px] text-slate-400 font-mono self-start">#{String(pkmn.id).padStart(3, '0')}</div>
                    <img
                      src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${pkmn.id}.png`}
                      alt={pkmn.displayName}
                      data-pokemon-sprite="true"
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 sm:w-14 sm:h-14 object-contain my-0.5 sm:my-1 group-hover:scale-110 transition-transform duration-200"
                      loading="lazy"
                    />
                    <div className="font-bold text-[10px] sm:text-xs text-white capitalize text-center truncate w-full">
                      {pkmn.displayName}
                    </div>
                    <div className="flex gap-0.5 sm:gap-1 mt-0.5 sm:mt-1 flex-wrap justify-center">
                      {pkmn.types.map((type) => (
                        <span
                          key={type}
                          className={`text-[8px] sm:text-[9px] px-1 sm:px-1.5 py-0.5 rounded font-semibold uppercase ${TYPE_COLORS[type].bg} ${TYPE_COLORS[type].text}`}
                        >
                          {TYPE_NAMES_PT[type]}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
            {filteredSpecies.length > 150 && (
              <div className="text-center text-[11px] text-slate-500 py-2">
                Mostrando 150 de {filteredSpecies.length} resultados. Use a barra de pesquisa para encontrar Pokémon específicos!
              </div>
            )}
          </div>

          {/* Selected Starter Preview Panel (Desktop) */}
          <div className="hidden md:flex md:col-span-5 bg-slate-800/50 border border-slate-700/60 rounded-xl p-4 flex-col justify-between items-center text-center relative overflow-y-auto custom-scrollbar min-h-0">
            {selectedStarter ? (
              <>
                <div className="w-full">
                  <div className="flex justify-between items-center text-xs text-slate-400 font-mono mb-1">
                    <span>NÍVEL 1</span>
                    <span>#{String(selectedStarter.id).padStart(4, '0')}</span>
                  </div>
                  <h2 className="text-xl font-extrabold text-white capitalize tracking-wide">
                    {selectedStarter.displayName}
                  </h2>
                  <div className="flex justify-center gap-1.5 my-2">
                    {selectedStarter.types.map((type) => (
                      <span
                        key={type}
                        className={`text-xs px-2.5 py-0.5 rounded-md font-bold uppercase tracking-wider ${TYPE_COLORS[type].bg} ${TYPE_COLORS[type].text}`}
                      >
                        {TYPE_NAMES_PT[type]}
                      </span>
                    ))}
                  </div>

                  {/* Big Image */}
                  <div className="relative py-2 flex justify-center items-center">
                    <div className="absolute w-28 h-28 bg-emerald-500/10 rounded-full blur-xl pointer-events-none"></div>
                    <img
                      src={getPokemonDisplaySprite(selectedStarter, 'artwork', spriteStyle)}
                      alt={selectedStarter.displayName}
                      data-pokemon-sprite="true"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.currentTarget as HTMLImageElement;
                        const fallback = getPokemonFallbackSprite(selectedStarter, 'artwork', spriteStyle);
                        if (fallback && target.src !== fallback) {
                          target.src = fallback;
                        }
                      }}
                      className="w-28 h-28 object-contain relative z-10 drop-shadow-[0_10px_15px_rgba(0,0,0,0.5)]"
                    />
                  </div>

                  {/* Base Stats Bars */}
                  <div className="w-full bg-slate-900/80 rounded-lg p-2.5 space-y-1.5 text-xs text-left border border-slate-700/40 my-2">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800 pb-1 mb-1">
                      Estatísticas Base
                    </div>
                    <StatBar label="HP" value={selectedStarter.baseStats.hp} color="bg-emerald-500" />
                    <StatBar label="Ataque" value={selectedStarter.baseStats.atk} color="bg-amber-500" />
                    <StatBar label="Defesa" value={selectedStarter.baseStats.def} color="bg-blue-500" />
                    <StatBar label="Atq. Esp." value={selectedStarter.baseStats.spAtk} color="bg-purple-500" />
                    <StatBar label="Def. Esp." value={selectedStarter.baseStats.spDef} color="bg-indigo-500" />
                    <StatBar label="Velocidade" value={selectedStarter.baseStats.spd} color="bg-pink-500" />
                  </div>
                </div>

                <button
                  onClick={handleConfirmSelect}
                  disabled={loading}
                  className="w-full mt-2 py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" /> Escolher {selectedStarter.displayName}
                </button>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400 text-xs">
                Selecione um Pokémon na lista
              </div>
            )}
          </div>

        </div>

        {/* Sticky Mobile Confirm Button */}
        <div className="md:hidden pt-2 mt-1 border-t border-slate-800 shrink-0">
          <button
            onClick={handleConfirmSelect}
            disabled={!selectedStarter || loading}
            className="w-full py-3 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-black text-sm rounded-xl shadow-lg shadow-emerald-950/50 flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4" />
            {selectedStarter ? `Escolher ${selectedStarter.displayName}` : 'Selecione um Pokémon'}
          </button>
        </div>
      </div>
    </div>
  );
};

const StatBar: React.FC<{ label: string; value: number; color: string }> = ({ label, value, color }) => {
  const percent = Math.min(100, Math.round((value / 160) * 100));
  return (
    <div className="flex items-center text-[11px] gap-2">
      <span className="w-16 text-slate-400 font-medium truncate">{label}</span>
      <div className="flex-1 bg-slate-800 h-2 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all duration-300`} style={{ width: `${percent}%` }}></div>
      </div>
      <span className="w-7 text-right font-mono font-bold text-slate-200">{value}</span>
    </div>
  );
};
