
import React, { useState, useEffect, useRef } from 'react';
import { PlayerProfile, SeasonStat, ExposureEvent, Position, CompetitiveLevel } from '../types';
import { NAMED_LEAGUES, GENERIC_LEVELS, COMPETITIVE_LEVEL_LABELS, POSITIONS, ATHLETIC_RATINGS } from '../constants';
import { Plus, Trash2, ChevronRight, Video, History, Zap, Check, ChevronsUpDown, Lightbulb, ChevronDown, User, GraduationCap, Info, Lock } from 'lucide-react';
import { missingAnswers } from '../lib/needed-answers.js';

interface Props {
  onSubmit: (profile: PlayerProfile) => void;
  isLoading: boolean;
}

// null = not answered. A question never starts with an answer in it.
const EMPTY_SEASON: SeasonStat = {
  year: null, teamName: '', competitiveLevel: null, namedLeagueRoute: true, minutesPlayedPercent: null,
  mainRole: null, goals: null, assists: null, gamesPlayed: null, cleanSheets: null, honors: ''
};

const EMPTY_PROFILE: PlayerProfile = {
  firstName: '',
  lastName: '',
  email: '',
  gender: null,
  dateOfBirth: '',
  citizenship: [],
  experienceLevel: [],
  position: null,
  secondaryPositions: [],
  dominantFoot: null,
  height: null, // put together from feet and inches when the form is sent
  gradYear: null,
  state: '',
  videoType: null,
  coachesContacted: null,
  responsesReceived: null,
  offersReceived: null,
  academics: { graduationYear: null, gpa: null, testScore: '' },
  athleticProfile: { speed: null, strength: null, endurance: null, workRate: null, technical: null, tactical: null },
  seasons: [EMPTY_SEASON],
  events: []
};

const numberOrNull = (raw: string) => (raw === '' ? null : Number(raw));

// A number field that never changes what was typed: "79.9" stays 79.9 and the browser refuses it, it does not
// become 79. The typed text stays on the screen as long as it means the stored number ("79." on the way to "79.9").
const NumberInput = ({ value, onNumber, ...props }: { value: number | null, onNumber: (value: number | null) => void }
  & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'>) => {
  const [text, setText] = useState('');
  return (
    <input
      type="number"
      {...props}
      value={numberOrNull(text) === value ? text : value ?? ''}
      onChange={(e) => { setText(e.target.value); onNumber(numberOrNull(e.target.value)); }}
    />
  );
};

// "_v2": drafts saved before 2026-12-24 hold the form's old first values, which nobody had answered.
const DRAFT_KEY = 'exposureEngine_profile_v2';

// Helper component for input labels
const Label = ({ children }: { children?: React.ReactNode }) => (
  <label className="block text-[11px] uppercase tracking-wider font-semibold text-slate-500 dark:text-slate-400 mb-1.5 font-mono">{children}</label>
);

// Helper for Section Headers with Info Toggle
const SectionHeader = ({ step, title, icon: Icon, infoText }: { step: string, title: string, icon: any, infoText: string }) => {
  const [showInfo, setShowInfo] = useState(false);
  
  return (
    <div className="mb-6">
      <div className="flex items-center pb-4 border-b border-slate-200 dark:border-white/5">
        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 mr-3 font-mono text-sm font-bold">
          {step}
        </div>
        <h3 className="text-lg font-medium text-slate-900 dark:text-white flex items-center mr-auto">
          {title}
          <Icon className="w-4 h-4 ml-2 text-slate-400 dark:text-slate-500" />
        </h3>
        <button
          type="button"
          onClick={() => setShowInfo(!showInfo)}
          className="text-slate-400 hover:text-emerald-500 transition-colors p-1"
          title="How this affects your score"
        >
          <Info className="w-4 h-4" />
        </button>
      </div>
      {showInfo && (
        <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-500/20 rounded-lg text-xs text-blue-800 dark:text-blue-200 leading-relaxed animate-fade-in">
          <span className="font-bold mr-1">Engine Logic:</span> {infoText}
        </div>
      )}
    </div>
  );
};

const CompetitiveLevelSelect = ({ seasonNumber, value, namedRoute, onSwitch, onChangeLevel }: {
  seasonNumber: number;
  value: CompetitiveLevel;
  namedRoute: boolean;
  onSwitch: (isNamed: boolean) => void;
  onChangeLevel: (level: CompetitiveLevel) => void;
}) => {
  const selectClass = "w-full bg-white dark:bg-slate-950/50 border border-slate-300 dark:border-slate-700/50 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 transition-all hover:border-slate-400 dark:hover:border-slate-600";

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => onSwitch(true)}
          className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${namedRoute ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 'bg-transparent border-slate-700/50 text-slate-400 hover:border-slate-600'}`}
        >
          NA Youth League
        </button>
        <button
          type="button"
          onClick={() => onSwitch(false)}
          className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${!namedRoute ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400' : 'bg-transparent border-slate-700/50 text-slate-400 hover:border-slate-600'}`}
        >
          Other / International
        </button>
      </div>
      <select
        className={selectClass}
        required
        aria-label={`Competitive level, season ${seasonNumber}`}
        value={value ?? ''}
        onChange={(e) => onChangeLevel(e.target.value as CompetitiveLevel)}
      >
        <option value="" disabled>Select level</option>
        {namedRoute ? (
          NAMED_LEAGUES.map(l => (
            <option key={l.value} value={l.value}>{l.label}</option>
          ))
        ) : (
          GENERIC_LEVELS.map(l => (
            <option key={l.value} value={l.value}>
              {l.label}{l.hint ? ` - ${l.hint}` : ''}
            </option>
          ))
        )}
      </select>
    </div>
  );
};

const COMMON_COUNTRIES = [
    "USA", "Canada", "Mexico", "Germany", "United Kingdom", "France", "Spain", "Brazil", "Argentina", "Japan", "South Korea", "Australia", "Other"
];

const CountryMultiSelect = ({ selected, onChange }: { selected: string[], onChange: (countries: string[]) => void }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const toggleCountry = (country: string) => {
    if (selected.includes(country)) {
      onChange(selected.filter(c => c !== country));
    } else {
      onChange([...selected, country]);
    }
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-white dark:bg-slate-950/50 border border-slate-300 dark:border-slate-700/50 rounded-lg p-2.5 text-sm text-left text-slate-900 dark:text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 transition-all hover:border-slate-400 dark:hover:border-slate-600 flex justify-between items-center group"
      >
        <span className="truncate block pr-6">
          {selected.length > 0 
            ? selected.join(', ') 
            : <span className="text-slate-400 dark:text-slate-500">Select Country...</span>}
        </span>
        <ChevronsUpDown className="w-4 h-4 text-slate-400 group-hover:text-emerald-500 absolute right-2.5" />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl max-h-60 overflow-y-auto">
          {COMMON_COUNTRIES.map((country) => (
            <div
              key={country}
              onClick={() => toggleCountry(country)}
              className="flex items-center px-3 py-2 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border-b border-slate-100 dark:border-slate-800/50 last:border-0"
            >
              <div className={`w-4 h-4 rounded border flex items-center justify-center mr-3 transition-colors ${selected.includes(country) ? 'bg-emerald-500 border-emerald-500' : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-950'}`}>
                {selected.includes(country) && <Check className="w-3 h-3 text-white" />}
              </div>
              <span className={`text-sm ${selected.includes(country) ? 'text-slate-900 dark:text-white font-medium' : 'text-slate-500 dark:text-slate-400'}`}>
                {country}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};


// DEMO DATA PRESETS
const DEMO_PROFILES: Record<string, Partial<PlayerProfile>> = {
  "Blue Chip D1 (MLS NEXT)": {
    firstName: 'Alex', lastName: 'Romero', gender: 'Male', position: 'CM', gradYear: 2026, citizenship: ['USA'],
    experienceLevel: [], videoType: 'Edited_Highlight_Reel', coachesContacted: 25, responsesReceived: 8, offersReceived: 1,
    academics: { graduationYear: 2026, gpa: 3.6, testScore: '1250 SAT' },
    athleticProfile: { speed: 'Elite', strength: 'Top_10_Percent', endurance: 'Elite', workRate: 'Elite', technical: 'Elite', tactical: 'Top_10_Percent' },
    seasons: [{ year: 2025, teamName: 'LA Galaxy Academy', competitiveLevel: 'MLS_NEXT' as CompetitiveLevel, namedLeagueRoute: true, minutesPlayedPercent: 90, mainRole: 'Key_Starter', goals: 8, assists: 12, gamesPlayed: 28, honors: 'All-American' }]
  },
  "Solid Recruit (ECNL)": {
    firstName: 'Liam', lastName: 'Smith', gender: 'Male', position: 'CB', gradYear: 2026, citizenship: ['USA'],
    experienceLevel: [], videoType: 'Edited_Highlight_Reel', coachesContacted: 15, responsesReceived: 2, offersReceived: 0,
    academics: { graduationYear: 2026, gpa: 3.2, testScore: '1100 SAT' },
    athleticProfile: { speed: 'Above_Average', strength: 'Top_10_Percent', endurance: 'Above_Average', workRate: 'Top_10_Percent', technical: 'Above_Average', tactical: 'Top_10_Percent' },
    seasons: [{ year: 2025, teamName: 'Mustang SC', competitiveLevel: 'ECNL_GA' as CompetitiveLevel, namedLeagueRoute: true, minutesPlayedPercent: 85, mainRole: 'Key_Starter', goals: 3, assists: 1, gamesPlayed: 24, honors: '1st Team All-Conference' }]
  },
  "High Academic D3 (ECNL RL)": {
    firstName: 'Emma', lastName: 'Davis', gender: 'Female', position: 'CDM', gradYear: 2025, citizenship: ['USA'],
    experienceLevel: [], videoType: 'Edited_Highlight_Reel', coachesContacted: 40, responsesReceived: 12, offersReceived: 2,
    academics: { graduationYear: 2025, gpa: 4.0, testScore: '1450 SAT' },
    athleticProfile: { speed: 'Average', strength: 'Average', endurance: 'Above_Average', workRate: 'Top_10_Percent', technical: 'Above_Average', tactical: 'Top_10_Percent' },
    seasons: [{ year: 2025, teamName: 'Crossfire', competitiveLevel: 'ECNL_RL_USYS_USL' as CompetitiveLevel, namedLeagueRoute: true, minutesPlayedPercent: 95, mainRole: 'Key_Starter', goals: 2, assists: 6, gamesPlayed: 20, honors: 'Scholar Athlete' }]
  },
  "D2/NAIA Target (NPL/USYS)": {
    firstName: 'Carlos', lastName: 'Mendez', gender: 'Male', position: 'RW', gradYear: 2026, citizenship: ['USA', 'Mexico'],
    experienceLevel: [], videoType: 'Raw_Game_Footage', coachesContacted: 10, responsesReceived: 1, offersReceived: 0,
    academics: { graduationYear: 2026, gpa: 2.8, testScore: '' },
    athleticProfile: { speed: 'Top_10_Percent', strength: 'Average', endurance: 'Above_Average', workRate: 'Above_Average', technical: 'Above_Average', tactical: 'Average' },
    seasons: [{ year: 2025, teamName: 'Local Club', competitiveLevel: 'NPL_Regional' as CompetitiveLevel, namedLeagueRoute: true, minutesPlayedPercent: 80, mainRole: 'Key_Starter', goals: 12, assists: 4, gamesPlayed: 22, honors: 'Team MVP' }]
  },
  "JUCO Route (Academic Risk)": {
    firstName: 'Jayden', lastName: 'Williams', gender: 'Male', position: 'ST', gradYear: 2025, citizenship: ['USA'],
    experienceLevel: [], videoType: 'Edited_Highlight_Reel', coachesContacted: 5, responsesReceived: 0, offersReceived: 0,
    academics: { graduationYear: 2025, gpa: 2.1, testScore: '' },
    athleticProfile: { speed: 'Elite', strength: 'Elite', endurance: 'Average', workRate: 'Average', technical: 'Top_10_Percent', tactical: 'Above_Average' },
    seasons: [{ year: 2025, teamName: 'Top Academy', competitiveLevel: 'MLS_NEXT' as CompetitiveLevel, namedLeagueRoute: true, minutesPlayedPercent: 70, mainRole: 'Key_Starter', goals: 15, assists: 2, gamesPlayed: 25, honors: 'Top Scorer' }]
  },
  "High School Star (No Club)": {
    firstName: 'Sarah', lastName: 'Johnson', gender: 'Female', position: 'CAM', gradYear: 2026, citizenship: ['USA'],
    experienceLevel: [], videoType: 'Raw_Game_Footage', coachesContacted: 0, responsesReceived: 0, offersReceived: 0,
    academics: { graduationYear: 2026, gpa: 3.5, testScore: '1200' },
    athleticProfile: { speed: 'Top_10_Percent', strength: 'Average', endurance: 'Average', workRate: 'Average', technical: 'Top_10_Percent', tactical: 'Average' },
    seasons: [{ year: 2025, teamName: 'Lincoln High', competitiveLevel: 'High_School' as CompetitiveLevel, namedLeagueRoute: true, minutesPlayedPercent: 100, mainRole: 'Key_Starter', goals: 20, assists: 15, gamesPlayed: 18, honors: 'State Player of Year' }]
  },
  "International / Semi-Pro": {
    firstName: 'Marco', lastName: 'Weber', gender: 'Male', position: 'CM', gradYear: 2026, citizenship: ['Other'], otherCitizenship: 'Germany',
    experienceLevel: ['Semi_Pro_UPSL_NPSL_WPSL'], videoType: 'Raw_Game_Footage', coachesContacted: 8, responsesReceived: 2, offersReceived: 0,
    academics: { graduationYear: 2026, gpa: 3.2, testScore: 'TOEFL Passed' },
    athleticProfile: { speed: 'Above_Average', strength: 'Above_Average', endurance: 'Top_10_Percent', workRate: 'Top_10_Percent', technical: 'Above_Average', tactical: 'Top_10_Percent' },
    seasons: [{ year: 2025, teamName: 'SV Bergisch Gladbach', competitiveLevel: 'Semi_Professional' as CompetitiveLevel, namedLeagueRoute: false, leagueName: 'Oberliga Niederrhein', minutesPlayedPercent: 75, mainRole: 'Rotation', goals: 3, assists: 4, gamesPlayed: 22, honors: '' }]
  },
  "Bench Warmer (MLS NEXT)": {
    firstName: 'Ethan', lastName: 'Hunt', gender: 'Male', position: 'GK', gradYear: 2027, citizenship: ['USA'],
    experienceLevel: [], videoType: 'None', coachesContacted: 5, responsesReceived: 0, offersReceived: 0,
    academics: { graduationYear: 2027, gpa: 3.3, testScore: '' },
    athleticProfile: { speed: 'Average', strength: 'Average', endurance: 'Average', workRate: 'Average', technical: 'Average', tactical: 'Average' },
    seasons: [{ year: 2025, teamName: 'Big Club', competitiveLevel: 'MLS_NEXT' as CompetitiveLevel, namedLeagueRoute: true, minutesPlayedPercent: 10, mainRole: 'Bench', goals: 0, assists: 0, gamesPlayed: 3, cleanSheets: 0, honors: '' }]
  },
  "The Ghost (No Video)": {
    firstName: 'Chris', lastName: 'Invisible', gender: 'Male', position: 'RB', gradYear: 2026, citizenship: ['USA'],
    experienceLevel: [], videoType: 'None', coachesContacted: 0, responsesReceived: 0, offersReceived: 0,
    academics: { graduationYear: 2026, gpa: 3.5, testScore: '' },
    athleticProfile: { speed: 'Elite', strength: 'Average', endurance: 'Top_10_Percent', workRate: 'Elite', technical: 'Above_Average', tactical: 'Average' },
    seasons: [{ year: 2025, teamName: 'ECNL Team', competitiveLevel: 'ECNL_GA' as CompetitiveLevel, namedLeagueRoute: true, minutesPlayedPercent: 90, mainRole: 'Key_Starter', goals: 5, assists: 8, gamesPlayed: 24, honors: '' }]
  },
  "Recreational / Beginner": {
    firstName: 'Sam', lastName: 'Rookie', gender: 'Male', position: 'CM', gradYear: 2028, citizenship: ['USA'],
    experienceLevel: [], videoType: 'None', coachesContacted: 0, responsesReceived: 0, offersReceived: 0,
    academics: { graduationYear: 2028, gpa: 3.0, testScore: '' },
    athleticProfile: { speed: 'Below_Average', strength: 'Below_Average', endurance: 'Average', workRate: 'Average', technical: 'Below_Average', tactical: 'Below_Average' },
    seasons: [{ year: 2025, teamName: 'Town Rec', competitiveLevel: 'Semi_Professional' as CompetitiveLevel, namedLeagueRoute: false, minutesPlayedPercent: 40, mainRole: 'Rotation', goals: 0, assists: 0, gamesPlayed: 10, honors: '' }]
  }
};

const PlayerInputForm: React.FC<Props> = ({ onSubmit, isLoading }) => {
  // Height state handled locally to allow ft/in inputs
  const [heightFt, setHeightFt] = useState<number | null>(null);
  const [heightIn, setHeightIn] = useState<number | null>(null);
  const hasHeight = heightFt !== null && heightIn !== null;
  // Height is optional, but one half without the other is no height.
  const heightStarted = heightFt !== null || heightIn !== null;

  // Demo Dropdown State
  const [isDemoOpen, setIsDemoOpen] = useState(false);
  const [isDemo, setIsDemo] = useState(false);
  const demoRef = useRef<HTMLDivElement>(null);

  // Needed answers that were missing at the last press of the button
  const [missing, setMissing] = useState<string[]>([]);

  // Info Button State (Ratings)
  const [showRatingsInfo, setShowRatingsInfo] = useState(false);
  // Info Button State (Offers)
  const [showOffersInfo, setShowOffersInfo] = useState(false);
  
  // Tip Rotation State
  const [currentTipIndex, setCurrentTipIndex] = useState(0);
  
  const loadingTips = [
    "Only 2% of high school athletes earn NCAA scholarships — but over 500,000 compete each year.",
    "Coaches decide in 30–60 seconds whether to keep watching your highlight tape.",
    "D3 schools can't offer athletic scholarships, but 80% of D3 athletes receive academic aid.",
    "There are 1,400+ colleges with men's soccer — 74% of D1 teams recruit internationally.",
    "98% of college coaches prefer personalized emails over generic outreach.",
    "Nearly 25,000 international athletes compete in the NCAA — a 283% increase since 2000."
  ];

  const US_REGIONS = [
    "Alabama", "Alaska", "Arizona", "Arkansas", "California - North", "California - South",
    "Colorado", "Connecticut", "Delaware", "District of Columbia", "Florida", "Georgia", 
    "Hawaii", "Idaho", "Illinois", "Indiana", "Iowa", "Kansas", "Kentucky", "Louisiana", 
    "Maine", "Maryland", "Massachusetts", "Michigan", "Minnesota", "Mississippi", "Missouri", 
    "Montana", "Nebraska", "Nevada", "New Hampshire", "New Jersey", "New Mexico", "New York", 
    "North Carolina", "North Dakota", "Ohio", "Oklahoma", "Oregon", "Pennsylvania", 
    "Rhode Island", "South Carolina", "South Dakota", "Tennessee", "Texas", "Utah", 
    "Vermont", "Virginia", "Washington", "West Virginia", "Wisconsin", "Wyoming", 
    "International / Other"
  ];

  const [profile, setProfile] = useState<PlayerProfile>(EMPTY_PROFILE);

  // Load from Local Storage on Mount
  useEffect(() => {
    localStorage.removeItem('exposureEngine_profile');
    const savedProfile = localStorage.getItem(DRAFT_KEY);
    if (savedProfile) {
      try {
        const { heightFt, heightIn, ...saved } = JSON.parse(savedProfile);
        setProfile({ ...EMPTY_PROFILE, ...saved });
        setHeightFt(heightFt ?? null);
        setHeightIn(heightIn ?? null);
      } catch (e) {
        console.error("Failed to load profile", e);
      }
    }
  }, []);

  // A demo profile is never kept: the next visit would open with somebody else's answers.
  const saveDraft = () => {
    if (!isDemo) localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...profile, heightFt, heightIn }));
  };

  // Save to Local Storage on Change
  useEffect(() => {
    // Debounce slightly to avoid rapid writes
    const timer = setTimeout(saveDraft, 500);
    return () => clearTimeout(timer);
  }, [profile, heightFt, heightIn, isDemo]);

  // Rotate tips while loading
  useEffect(() => {
    let interval: ReturnType<typeof setInterval>;
    if (isLoading) {
      interval = setInterval(() => {
        setCurrentTipIndex((prev) => (prev + 1) % loadingTips.length);
      }, 3000);
    }
    return () => clearInterval(interval);
  }, [isLoading]);

  // Click outside listener for demo dropdown
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (demoRef.current && !demoRef.current.contains(event.target as Node)) {
        setIsDemoOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleInputChange = (field: keyof PlayerProfile, value: any) => {
    setProfile(prev => ({ ...prev, [field]: value }));
  };

  const handleAcademicChange = (field: keyof typeof profile.academics, value: any) => {
    setProfile(prev => ({
      ...prev,
      academics: { ...prev.academics, [field]: value }
    }));
  };

  const handleAthleticChange = (field: keyof typeof profile.athleticProfile, value: any) => {
    setProfile(prev => ({
      ...prev,
      athleticProfile: { ...prev.athleticProfile, [field]: value }
    }));
  };

  const toggleSecondaryPosition = (pos: Position) => {
    setProfile(prev => {
      const current = prev.secondaryPositions || [];
      if (current.includes(pos)) {
        return { ...prev, secondaryPositions: current.filter(p => p !== pos) };
      }
      if (current.length >= 2) return prev; // Max 2
      return { ...prev, secondaryPositions: [...current, pos] };
    });
  };

  const updateSeason = (index: number, field: keyof SeasonStat, value: any) => {
    const newSeasons = [...profile.seasons];
    // @ts-ignore
    newSeasons[index] = { ...newSeasons[index], [field]: value };
    setProfile(prev => ({ ...prev, seasons: newSeasons }));
  };

  const addSeason = () => {
    setProfile(prev => ({
      ...prev,
      seasons: [...prev.seasons, { ...EMPTY_SEASON, namedLeagueRoute: prev.seasons[prev.seasons.length - 1].namedLeagueRoute ?? true }]
    }));
  };

  const removeSeason = (index: number) => {
    setProfile(prev => ({
      ...prev,
      seasons: prev.seasons.filter((_, i) => i !== index)
    }));
  };

  const addEvent = () => {
    setProfile(prev => ({
      ...prev,
      events: [
        ...prev.events,
        { name: '', type: null, collegesNoted: '' }
      ]
    }));
  };

  const updateEvent = (index: number, field: keyof ExposureEvent, value: any) => {
    const newEvents = [...profile.events];
    newEvents[index] = { ...newEvents[index], [field]: value };
    setProfile(prev => ({ ...prev, events: newEvents }));
  };

  const removeEvent = (index: number) => {
    setProfile(prev => ({
      ...prev,
      events: prev.events.filter((_, i) => i !== index)
    }));
  };

  const fillDemoData = (key: string) => {
    const demoData = DEMO_PROFILES[key];
    if (!demoData) return;

    saveDraft(); // the person's own answers so far, before the demo takes the screen
    setIsDemo(true);
    setHeightFt(5);
    setHeightIn(10);
    // From the empty profile, not over the person's own: a demo never goes out under their email
    setProfile({
      ...EMPTY_PROFILE,
      ...demoData,
      state: 'California - South',
      // Ensure citizenship is array for demo data
      citizenship: Array.isArray(demoData.citizenship) ? demoData.citizenship : ['USA'],
      dateOfBirth: '2007-06-15',
      secondaryPositions: [],
      events: [
        { name: 'Surf Cup', type: 'Showcase', collegesNoted: '' }
      ]
    });
    setIsDemoOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // Ensure GPA is a clean number on submit
    const gpaNum = parseFloat(String(profile.academics.gpa));
    const cleanProfile = {
      ...profile,
      height: hasHeight ? `${heightFt}'${heightIn}"` : null,
      academics: {
        ...profile.academics,
        gpa: !isNaN(gpaNum) ? gpaNum : null,
      },
      // An event row nobody filled in is no event
      events: profile.events.filter(event => event.name.trim() || event.type || event.collegesNoted.trim()),
    };
    // The browser already asks for each needed answer; this is the same list the server checks.
    const missing = missingAnswers(cleanProfile);
    setMissing(missing);
    if (missing.length > 0) return;
    saveDraft();
    onSubmit(cleanProfile);
  };

  // Calculate CM for display
  const heightCm = hasHeight ? Math.round((heightFt * 30.48) + (heightIn * 2.54)) : null;

  const inputClass = "w-full bg-white dark:bg-slate-950/50 border border-slate-300 dark:border-slate-700/50 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 transition-all placeholder:text-slate-400 dark:placeholder:text-slate-600 hover:border-slate-400 dark:hover:border-slate-600";
  const selectClass = "w-full bg-white dark:bg-slate-950/50 border border-slate-300 dark:border-slate-700/50 rounded-lg p-2.5 text-sm text-slate-900 dark:text-white focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/50 transition-all appearance-none cursor-pointer hover:border-slate-400 dark:hover:border-slate-600";

  return (
    <form onSubmit={handleSubmit} className="space-y-6 animate-slide-up">
      
      {/* Demo Button & Dropdown */}
      <div className="flex justify-end relative" ref={demoRef}>
        <button 
          type="button"
          onClick={() => setIsDemoOpen(!isDemoOpen)}
          className="flex items-center space-x-2 px-3 py-1.5 bg-slate-100 dark:bg-white/5 hover:bg-slate-200 dark:hover:bg-white/10 border border-slate-300 dark:border-white/10 rounded-lg text-xs font-mono text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors group"
        >
           <Zap className="w-3.5 h-3.5 text-emerald-500 group-hover:animate-pulse" />
           <span>Load Demo Profile</span>
           <ChevronDown className={`w-3 h-3 transition-transform ${isDemoOpen ? 'rotate-180' : ''}`} />
        </button>

        {isDemoOpen && (
          <div className="absolute right-0 top-full mt-2 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-2xl z-50 overflow-hidden">
            <div className="py-1">
              {Object.keys(DEMO_PROFILES).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => fillDemoData(key)}
                  className="w-full text-left px-4 py-2 text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors border-b border-slate-100 dark:border-slate-800/50 last:border-0"
                >
                  {key}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* SECTION 1: BASICS & ATHLETIC PROFILE */}
      <div className="relative z-40 bg-white dark:bg-slate-900/60 backdrop-blur-sm p-6 md:p-8 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg dark:shadow-black/20">
        <SectionHeader 
          step="01" 
          title="Player Bio & Physical" 
          icon={User} 
          infoText="Your physical profile (Height, Dominant Foot) and Maturity (Age/Experience) help determine your 'Physical Ceiling'."
        />
        
        {/* Row 1: Names, Email & Gender */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-6">
          <div>
            <Label>First Name</Label>
            <input
              type="text"
              required
              className={inputClass}
              placeholder="e.g. John"
              value={profile.firstName}
              onChange={(e) => handleInputChange('firstName', e.target.value)}
            />
          </div>
          <div>
            <Label>Last Name</Label>
            <input
              type="text"
              required
              className={inputClass}
              placeholder="e.g. Doe"
              value={profile.lastName}
              onChange={(e) => handleInputChange('lastName', e.target.value)}
            />
          </div>
          <div>
            <Label>Email</Label>
            <input
              type="email"
              className={inputClass}
              placeholder="e.g. john@example.com"
              value={profile.email || ''}
              onChange={(e) => handleInputChange('email', e.target.value)}
            />
          </div>
          <div>
            <Label>Gender</Label>
            {/* Real radio buttons, so the browser asks for this answer like for every other needed one */}
            <div className="grid grid-cols-2 gap-2">
              {(['Male', 'Female'] as const).map(gender => (
                <label
                  key={gender}
                  className={`relative py-2.5 text-sm text-center cursor-pointer rounded-lg border transition-all focus-within:ring-2 focus-within:ring-emerald-500/50 ${
                    profile.gender === gender
                      ? 'bg-emerald-500/10 dark:bg-emerald-500/20 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                      : 'bg-white dark:bg-slate-950/50 border-slate-300 dark:border-slate-700/50 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
                  }`}
                >
                  <input
                    type="radio"
                    name="gender"
                    value={gender}
                    required
                    checked={profile.gender === gender}
                    onChange={() => handleInputChange('gender', gender)}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  {gender}
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Row 2: Grad Year, DOB, State */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
           <div>
            <Label>HS Grad Year</Label>
            <NumberInput
              min={2024}
              max={2030}
              required
              className={`${inputClass} font-mono`}
              placeholder={`e.g. ${new Date().getFullYear() + 1}`}
              value={profile.gradYear}
              onNumber={(newVal) => {
                handleInputChange('gradYear', newVal);
                handleAcademicChange('graduationYear', newVal);
              }}
            />
          </div>
          <div>
            <Label>Date of Birth</Label>
             <input
              type="date"
              required
              className={`${inputClass} font-mono`}
              value={profile.dateOfBirth}
              onChange={(e) => handleInputChange('dateOfBirth', e.target.value)}
            />
          </div>
          <div>
            <Label>State / Region</Label>
            <div className="relative">
              <select
                className={selectClass}
                value={US_REGIONS.includes(profile.state) ? profile.state : (profile.state ? "International / Other" : "")}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "International / Other") {
                    handleInputChange('state', 'Other');
                  } else {
                    handleInputChange('state', val);
                  }
                }}
              >
                <option value="" disabled>Select State</option>
                {US_REGIONS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
               <div className="absolute right-3 top-3 pointer-events-none text-slate-500">
                <ChevronRight className="w-4 h-4 rotate-90" />
              </div>
            </div>
             {(!US_REGIONS.includes(profile.state) && profile.state !== "") || profile.state === "International / Other" || profile.state === "Other" ? (
               <div className="mt-2 animate-fade-in">
                 <input
                  type="text"
                  placeholder="Enter State or Region"
                  className={`${inputClass} border-emerald-500/30 focus:border-emerald-500`}
                  value={profile.state === "International / Other" || profile.state === "Other" ? "" : profile.state}
                  onChange={(e) => handleInputChange('state', e.target.value)}
                  autoFocus
                />
               </div>
            ) : null}
          </div>
        </div>
        
        {/* Row 2.5: Citizenship & Maturity */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
           <div>
            <Label>Nationality / Citizenship</Label>
            <CountryMultiSelect 
              selected={profile.citizenship}
              onChange={(c) => handleInputChange('citizenship', c)}
            />
            {/* Show manual input if 'Other' is selected */}
            {profile.citizenship?.includes("Other") && (
               <div className="mt-2 animate-fade-in">
                 <input
                  type="text"
                  placeholder="Type Country (e.g. Dual Citizenship)"
                  className={`${inputClass} border-emerald-500/30 focus:border-emerald-500`}
                  value={profile.otherCitizenship || ""}
                  onChange={(e) => handleInputChange('otherCitizenship', e.target.value)}
                  autoFocus
                />
               </div>
            )}
          </div>
        </div>

        {/* Experience Level Cards (Multi-Select) */}
        <div className="mb-6">
          <Label>Adult / International Experience (select all that apply)</Label>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
            {([
              { value: 'Youth_Club_Only' as const, label: 'Youth Club Only', desc: 'No adult or international league experience yet' },

              { value: 'Adult_Amateur_League' as const, label: 'Adult Amateur / Sunday League', desc: 'Playing in an adult rec or amateur league' },
              { value: 'Semi_Pro_UPSL_NPSL_WPSL' as const, label: 'Semi-Pro', desc: 'Competitive league: UPSL, NPSL, WPSL, USL2, etc.' },
              { value: 'International_Academy_U19' as const, label: 'Intl Academy', desc: 'Pro club youth academy abroad (e.g., Bundesliga U19)' },
              { value: 'Pro_Academy_Reserve' as const, label: 'Pro Academy / Reserve', desc: 'Actual pro reserve team (e.g., LA Galaxy II, NYCFC II)' },
            ]).map(opt => {
              const isSelected = profile.experienceLevel.includes(opt.value);
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    const current = profile.experienceLevel;
                    if (opt.value === 'Youth_Club_Only') {
                      // Youth Club Only is mutually exclusive — clears all others
                      handleInputChange('experienceLevel', isSelected ? [] : ['Youth_Club_Only']);
                    } else {
                      // Toggle this option, remove Youth_Club_Only if present
                      const without = current.filter(v => v !== 'Youth_Club_Only' && v !== opt.value);
                      const next = isSelected ? without : [...without, opt.value];
                      handleInputChange('experienceLevel', next);
                    }
                  }}
                  className={`text-left p-3 rounded-lg border transition-all relative ${
                    isSelected
                      ? 'bg-emerald-500/10 dark:bg-emerald-500/20 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                      : 'bg-white dark:bg-slate-950/50 border-slate-300 dark:border-slate-700/50 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
                  }`}
                >
                  {isSelected && (
                    <Check className="absolute top-2 right-2 w-3.5 h-3.5 text-emerald-500" />
                  )}
                  <div className="text-sm font-medium pr-5">{opt.label}</div>
                  <div className={`text-[11px] mt-0.5 ${
                    isSelected
                      ? 'text-emerald-600/70 dark:text-emerald-400/70'
                      : 'text-slate-400 dark:text-slate-500'
                  }`}>{opt.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 3: Height & Foot */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div>
            <Label>Height</Label>
            <div className="flex items-center space-x-2">
               <div className="relative flex-1">
                 <NumberInput
                   min="4" max="7"
                   required={heightStarted}
                   value={heightFt}
                   onNumber={setHeightFt}
                   className={`${inputClass} pr-8`} 
                 />
                 <span className="absolute right-3 top-2.5 text-slate-500 text-xs font-mono">ft</span>
               </div>
               <div className="relative flex-1">
                 <NumberInput
                   min="0" max="11"
                   required={heightStarted}
                   value={heightIn}
                   onNumber={setHeightIn}
                   className={`${inputClass} pr-8`} 
                 />
                 <span className="absolute right-3 top-2.5 text-slate-500 text-xs font-mono">in</span>
               </div>
               <div className="w-16 text-center">
                 {heightCm !== null && <span className="text-xs text-slate-500 font-mono">({heightCm}cm)</span>}
               </div>
            </div>
          </div>
          <div>
            <Label>Dominant Foot</Label>
            <div className="grid grid-cols-3 gap-2">
              {["Right", "Left", "Both"].map(foot => (
                <button
                  key={foot}
                  type="button"
                  onClick={() => handleInputChange('dominantFoot', foot)}
                  className={`py-2.5 text-sm rounded-lg border transition-all ${
                    profile.dominantFoot === foot
                      ? 'bg-emerald-500/10 dark:bg-emerald-500/20 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                      : 'bg-white dark:bg-slate-950/50 border-slate-300 dark:border-slate-700/50 text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900'
                  }`}
                >
                  {foot}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Row 4: Positions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div>
            <Label>Primary Position</Label>
            <div className="relative">
              <select
                className={selectClass}
                required
                aria-label="Primary position"
                value={profile.position ?? ''}
                onChange={(e) => handleInputChange('position', e.target.value)}
              >
                <option value="" disabled>Select position</option>
                {POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}
              </select>
              <div className="absolute right-3 top-3 pointer-events-none text-slate-500">
                <ChevronRight className="w-4 h-4 rotate-90" />
              </div>
            </div>
          </div>
          <div>
             <Label>Secondary Positions (Max 2)</Label>
             <div className="flex flex-wrap gap-2 min-h-[42px] p-1.5 rounded-lg border border-slate-300 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-950/30">
                {POSITIONS.filter(p => p !== profile.position).map(p => {
                  const isSelected = profile.secondaryPositions.includes(p);
                  const isMax = profile.secondaryPositions.length >= 2;
                  return (
                    <button
                      key={p}
                      type="button"
                      disabled={!isSelected && isMax}
                      onClick={() => toggleSecondaryPosition(p)}
                      className={`text-[10px] px-2 py-1 rounded transition-colors border ${
                        isSelected 
                        ? 'bg-emerald-100 dark:bg-emerald-500/20 border-emerald-500/50 text-emerald-600 dark:text-emerald-400' 
                        : 'bg-white dark:bg-slate-900 border-transparent text-slate-500 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                      } ${!isSelected && isMax ? 'opacity-30 cursor-not-allowed' : ''}`}
                    >
                      {p}
                    </button>
                  );
                })}
             </div>
          </div>
        </div>

        {/* Row 5: Athletic Standards */}
        <div className="border-t border-slate-200 dark:border-white/5 pt-6">
           <div className="flex items-center mb-1">
               <h4 className="text-sm font-medium text-slate-900 dark:text-white flex items-center mr-2">
                  <Zap className="w-4 h-4 mr-2 text-emerald-500 dark:text-emerald-400" />
                  Player Ratings (vs. Teammates)
               </h4>
               <button 
                 type="button" 
                 onClick={() => setShowRatingsInfo(!showRatingsInfo)}
                 className="text-slate-400 hover:text-emerald-500 transition-colors"
               >
                 <Info className="w-3.5 h-3.5" />
               </button>
           </div>
           
           {showRatingsInfo && (
             <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-500/20 rounded-lg text-xs text-blue-800 dark:text-blue-200 leading-relaxed animate-fade-in">
               Be honest with your self-assessment. It is subjective, but honesty helps you get accurate answers.
             </div>
           )}

           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { label: 'Speed (Accel / Top Speed)', key: 'speed' },
                { label: 'Strength / Physicality', key: 'strength' },
                { label: 'Endurance / Stamina', key: 'endurance' },
                { label: 'Work Rate / Intensity', key: 'workRate' },
                { label: 'Technical Ability', key: 'technical' },
                { label: 'Tactical Understanding', key: 'tactical' }
              ].map((attr) => (
                 <div key={attr.key}>
                    <Label>{attr.label}</Label>
                    <div className="relative">
                      <select
                        className={`${selectClass} text-xs py-2`}
                        required
                        aria-label={attr.label}
                        value={profile.athleticProfile[attr.key as keyof typeof profile.athleticProfile] ?? ''}
                        onChange={(e) => handleAthleticChange(attr.key as any, e.target.value)}
                      >
                        <option value="" disabled>Select rating</option>
                        {ATHLETIC_RATINGS.map(r => (
                          <option key={r} value={r}>{r.replace(/_/g, ' ')}</option>
                        ))}
                      </select>
                      <div className="absolute right-3 top-2.5 pointer-events-none text-slate-500">
                        <ChevronRight className="w-3 h-3 rotate-90" />
                      </div>
                    </div>
                 </div>
              ))}
           </div>
        </div>

      </div>

      {/* SECTION 2: ACADEMICS */}
      <div className="relative z-30 bg-white dark:bg-slate-900/60 backdrop-blur-sm p-6 md:p-8 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg dark:shadow-black/20">
        <SectionHeader 
          step="02" 
          title="Academic Standing" 
          icon={GraduationCap} 
          infoText="Your GPA acts as a 'Gatekeeper'. A GPA below 3.0 significantly reduces D3 visibility (no athletic scholarships) and removes high-academic D1s from your realistic list."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label>GPA (Unweighted)</Label>
            <div className="relative">
              <input
                type="text"
                inputMode="decimal"
                required
                className={`${inputClass} font-mono pl-3`}
                pattern=".*\d.*"
                title="Your GPA as a number, e.g. 3.5"
                value={profile.academics.gpa ?? ''}
                onChange={(e) => {
                  const raw = e.target.value;
                  // Allow empty, digits, and one decimal point while typing
                  if (raw === '' || /^\d*\.?\d{0,2}$/.test(raw)) {
                    handleAcademicChange('gpa', raw);
                  }
                }}
                onBlur={(e) => {
                  // On blur, clamp to 0-4.0 range and normalize
                  const num = parseFloat(e.target.value);
                  if (!isNaN(num)) {
                    handleAcademicChange('gpa', Math.min(num, 4.0));
                  } else {
                    handleAcademicChange('gpa', '');
                  }
                }}
                placeholder="e.g. 3.5"
              />
            </div>
          </div>
          <div>
            <Label>Test Score (Optional)</Label>
            <input
              type="text"
              placeholder="e.g. 1300 SAT"
              className={`${inputClass} font-mono`}
              value={profile.academics.testScore || ''}
              onChange={(e) => handleAcademicChange('testScore', e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* SECTION 3: SEASON HISTORY */}
      <div className="relative z-20 bg-white dark:bg-slate-900/60 backdrop-blur-sm p-6 md:p-8 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg dark:shadow-black/20">
        <div className="flex justify-between items-center mb-6">
          <SectionHeader 
            step="03" 
            title="Season History" 
            icon={History} 
            infoText="The engine calculates a 'League Coefficient' based on where you play and how much you play. **Pro Tip:** Entering at least your last 3 seasons provides the most accurate trend analysis."
          />
          <button type="button" onClick={addSeason} className="text-xs text-emerald-600 dark:text-emerald-400 hover:text-emerald-500 dark:hover:text-emerald-300 flex items-center font-medium bg-emerald-100 dark:bg-emerald-500/10 px-3 py-1.5 rounded-full border border-emerald-500/20 transition-all hover:bg-emerald-200 dark:hover:bg-emerald-500/20 mb-6">
            <Plus className="w-3 h-3 mr-1" /> Add Season
          </button>
        </div>
        
        <div className="space-y-6">
          {profile.seasons.map((season, idx) => (
            <div key={idx} className="p-5 bg-slate-50 dark:bg-slate-950/40 rounded-xl border border-slate-200 dark:border-white/5 relative group hover:border-slate-300 dark:hover:border-slate-600 transition-colors" style={{ zIndex: 20 - idx }}>
              {idx > 0 && (
                <button
                  type="button"
                  onClick={() => removeSeason(idx)}
                  className="absolute top-3 right-3 text-slate-400 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 p-1 rounded-md hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                 <div>
                    <Label>Year</Label>
                    <NumberInput
                      required
                      className={`${inputClass} py-1.5 font-mono text-center`}
                      placeholder={`e.g. ${new Date().getFullYear()}`}
                      aria-label={`Year, season ${idx + 1}`}
                      value={season.year}
                      onNumber={(n) => updateSeason(idx, 'year', n)}
                    />
                 </div>
                 <div className="col-span-2 md:col-span-2">
                    <Label>Competitive Level</Label>
                    <CompetitiveLevelSelect
                      seasonNumber={idx + 1}
                      value={season.competitiveLevel}
                      namedRoute={season.namedLeagueRoute ?? true}
                      onSwitch={(isNamed) => {
                        const newSeasons = [...profile.seasons];
                        newSeasons[idx] = { ...newSeasons[idx], namedLeagueRoute: isNamed, competitiveLevel: null };
                        setProfile(prev => ({ ...prev, seasons: newSeasons }));
                      }}
                      onChangeLevel={(level) => updateSeason(idx, 'competitiveLevel', level)}
                    />
                    <div className="mt-2">
                      <input
                        type="text"
                        placeholder="Team / League Name (optional)"
                        className={`${inputClass} py-1.5 text-xs`}
                        value={season.leagueName || ''}
                        onChange={(e) => updateSeason(idx, 'leagueName', e.target.value)}
                      />
                    </div>
                 </div>
                 <div>
                    <Label>Role</Label>
                    <select
                      className={`${inputClass} py-1.5`}
                      required
                      aria-label={`Role, season ${idx + 1}`}
                      value={season.mainRole ?? ''}
                      onChange={(e) => updateSeason(idx, 'mainRole', e.target.value)}
                    >
                      <option value="" disabled>Select role</option>
                      <option value="Key_Starter">Starter (Plays &gt;70% of match)</option>
                      <option value="Rotation">Rotation (Plays 30-70% of match)</option>
                      <option value="Bench">Reserve (Plays &lt;30% of match)</option>
                      <option value="Injured">Injured / Did Not Play</option>
                    </select>
                 </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-4">
                 <div>
                    <Label>Team Name</Label>
                    <input
                      type="text"
                      className={`${inputClass} py-1.5`}
                      value={season.teamName}
                      onChange={(e) => updateSeason(idx, 'teamName', e.target.value)}
                    />
                 </div>
                 <div>
                    <Label>Honors / Awards</Label>
                     <input
                      type="text"
                      className={`${inputClass} py-1.5`}
                      value={season.honors}
                      onChange={(e) => updateSeason(idx, 'honors', e.target.value)}
                    />
                 </div>
              </div>
              
              {/* New Stats Grid Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                  <div>
                    <Label>Games Played</Label>
                    <NumberInput
                      min="0"
                      className={`${inputClass} py-1.5 font-mono`}
                      required
                      aria-label={`Games played, season ${idx + 1}`}
                      value={season.gamesPlayed}
                      onNumber={(n) => updateSeason(idx, 'gamesPlayed', n)}
                    />
                  </div>
                  
                  {/* Conditional GK Stats or Standard Stats */}
                  {profile.position === 'GK' ? (
                    <div>
                      <Label>Clean Sheets</Label>
                      <NumberInput
                        min="0"
                        className={`${inputClass} py-1.5 font-mono`}
                        value={season.cleanSheets}
                        onNumber={(n) => updateSeason(idx, 'cleanSheets', n)}
                      />
                    </div>
                  ) : (
                    <>
                      <div>
                        <Label>Goals</Label>
                        <NumberInput
                          min="0"
                          className={`${inputClass} py-1.5 font-mono`}
                          value={season.goals}
                          onNumber={(n) => updateSeason(idx, 'goals', n)}
                        />
                      </div>
                      <div>
                        <Label>Assists</Label>
                        <NumberInput
                          min="0"
                          className={`${inputClass} py-1.5 font-mono`}
                          value={season.assists}
                          onNumber={(n) => updateSeason(idx, 'assists', n)}
                        />
                      </div>
                    </>
                  )}
              </div>

              <div>
                <Label>Minutes Played %</Label>
                {/* A number, not a slider: a slider always shows a value, also when nobody has answered */}
                <NumberInput
                  min="0"
                  max="100"
                  required
                  className={`${inputClass} py-1.5 font-mono`}
                  placeholder="0 to 100"
                  aria-label={`Minutes played in percent, season ${idx + 1}`}
                  value={season.minutesPlayedPercent}
                  onNumber={(n) => updateSeason(idx, 'minutesPlayedPercent', n)}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 4: MARKET REALITY */}
      <div className="relative z-10 bg-white dark:bg-slate-900/60 backdrop-blur-sm p-6 md:p-8 rounded-2xl border border-slate-200 dark:border-white/5 shadow-lg dark:shadow-black/20">
        <SectionHeader 
          step="04" 
          title="Market Reality" 
          icon={Video} 
          infoText="This calculates your 'Market Execution Score'. Even elite talent can be invisible without Video (0.6x penalty) or Outreach. High contact volume with low replies signals a 'Targeting Issue'."
        />
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
           {/* Video Selection Card */}
           <div className="space-y-3">
              <Label>Video Availability</Label>
              <div className="relative">
                <select
                  className={selectClass}
                  required
                  aria-label="Video availability"
                  value={profile.videoType ?? ''}
                  onChange={(e) => handleInputChange('videoType', e.target.value)}
                >
                  <option value="" disabled>Select video</option>
                  <option value="None">No Video</option>
                  <option value="Raw_Game_Footage">Raw Game Footage (Unedited)</option>
                  <option value="Edited_Highlight_Reel">Edited Highlight Reel</option>
                </select>
                <div className="absolute right-3 top-3 pointer-events-none text-slate-500">
                  <ChevronRight className="w-4 h-4 rotate-90" />
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed pl-1">
                {profile.videoType === 'None' 
                  ? "WARNING: Without video, your visibility score will be severely penalized."
                  : profile.videoType === 'Raw_Game_Footage'
                  ? "Raw footage is better than nothing, but coaches prefer concise reels."
                  : profile.videoType === 'Edited_Highlight_Reel'
                  ? "Great. An edited reel is the industry standard for remote recruiting."
                  : null}
              </p>
           </div>
           
           <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <Label>Coaches Emailed</Label>
                <NumberInput
                  min="0"
                  required
                  className={`${inputClass} font-mono`}
                  aria-label="Coaches emailed"
                  value={profile.coachesContacted}
                  onNumber={(n) => handleInputChange('coachesContacted', n)}
                />
              </div>
              <div>
                <Label>Personal Replies</Label>
                <NumberInput
                  min="0"
                  required
                  className={`${inputClass} font-mono`}
                  aria-label="Personal replies"
                  value={profile.responsesReceived}
                  onNumber={(n) => handleInputChange('responsesReceived', n)}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                   <Label><span className="text-emerald-600 dark:text-emerald-400 font-bold">Concrete Offers</span></Label>
                   <button 
                     type="button" 
                     onClick={() => setShowOffersInfo(!showOffersInfo)}
                     className="text-emerald-600/50 hover:text-emerald-500 dark:text-emerald-400/50 dark:hover:text-emerald-400 transition-colors"
                   >
                     <Info className="w-3 h-3" />
                   </button>
                </div>

                {showOffersInfo && (
                   <div className="mb-2 p-2 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-500/20 rounded text-[10px] text-emerald-800 dark:text-emerald-200 leading-snug animate-fade-in">
                     An offer that is ready with concrete numbers and ready to commit and sign.
                   </div>
                )}

                <NumberInput
                  className={`${inputClass} font-mono border-emerald-500/30 bg-emerald-50/30 dark:bg-emerald-900/10 dark:border-emerald-500/30 focus:border-emerald-500`}
                  min="0"
                  required
                  aria-label="Concrete offers"
                  value={profile.offersReceived}
                  onNumber={(n) => handleInputChange('offersReceived', n)}
                />
              </div>
           </div>
        </div>

        <div className="border-t border-slate-200 dark:border-white/5 pt-6">
          <div className="flex justify-between items-center mb-4">
             <Label>Showcase Events (Last 12 Months)</Label>
             <button type="button" onClick={addEvent} className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center hover:text-emerald-500 dark:hover:text-emerald-300 transition-colors">
                <Plus className="w-3 h-3 mr-1" /> Add Event
             </button>
          </div>
          
          <div className="space-y-3">
            {profile.events.length === 0 && (
             <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950/30 border border-dashed border-slate-300 dark:border-slate-700 text-center">
               <span className="text-xs text-slate-500">No events added.</span>
             </div>
            )}
            {profile.events.map((event, idx) => (
              <div key={idx} className="flex flex-col sm:flex-row gap-3 items-start p-3 bg-slate-50 dark:bg-slate-950/40 rounded-lg border border-slate-200 dark:border-white/5">
                 <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input 
                      placeholder="Event Name" 
                      className={`${inputClass} py-1.5 text-xs bg-white dark:bg-slate-900 border-none`}
                      value={event.name}
                      onChange={(e) => updateEvent(idx, 'name', e.target.value)}
                    />
                    <select
                      className={`${inputClass} py-1.5 text-xs bg-white dark:bg-slate-900 border-none`}
                      aria-label={`Event type, event ${idx + 1}`}
                      value={event.type ?? ''}
                      onChange={(e) => updateEvent(idx, 'type', e.target.value)}
                    >
                      <option value="" disabled>Select type</option>
                      <option value="Showcase">Showcase</option>
                      <option value="ID_Camp">ID Camp</option>
                      <option value="ODP">ODP / Select</option>
                      <option value="HS_Playoffs">HS Playoffs</option>
                    </select>
                    <input 
                      placeholder="e.g. UCLA, Cal State, SDSU" 
                      className={`${inputClass} py-1.5 text-xs bg-white dark:bg-slate-900 border-none`}
                      value={event.collegesNoted}
                      onChange={(e) => updateEvent(idx, 'collegesNoted', e.target.value)}
                    />
                 </div>
                 <button type="button" aria-label={`Remove event ${idx + 1}`} onClick={() => removeEvent(idx)} className="text-slate-400 dark:text-slate-600 hover:text-red-500 dark:hover:text-red-400 p-2 sm:self-center">
                    <Trash2 className="w-4 h-4" />
                 </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Submit Section */}
      <div className="pt-4 pb-8">
        {missing.length > 0 && (
          <p role="alert" className="mb-3 text-center text-sm text-red-700 dark:text-red-300">
            Please answer first: {missing.join(', ')}.
          </p>
        )}
        <div className={`relative p-2 rounded-2xl border-2 border-dashed transition-all duration-300 ${
           isLoading 
            ? 'border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/10' 
            : 'border-blue-300 dark:border-blue-500/30 hover:border-blue-400/50 bg-blue-50 dark:bg-blue-900/5'
        }`}>
            {isLoading ? (
               <div className="flex flex-col items-center justify-center py-6">
                  {/* Spinner */}
                  <div className="relative w-12 h-12 mb-4">
                      <div className="absolute inset-0 border-4 border-slate-200 dark:border-slate-800 rounded-full"></div>
                      <div className="absolute inset-0 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                  </div>
                  <h4 className="text-slate-900 dark:text-white font-bold text-lg mb-2 animate-pulse">Analyzing Profile...</h4>
                  <div className="h-12 flex items-center justify-center w-full">
                    <p key={currentTipIndex} className="text-emerald-600 dark:text-emerald-400 text-xs md:text-sm text-center max-w-md px-4 font-medium animate-fade-in flex items-center justify-center">
                        <Lightbulb className="w-4 h-4 mr-2 inline-block shrink-0" />
                        "{loadingTips[currentTipIndex]}"
                    </p>
                  </div>
               </div>
            ) : (
                <button
                  type="submit"
                  className="w-full py-4 rounded-xl font-bold text-base md:text-lg flex items-center justify-center bg-gradient-to-r from-emerald-500 to-emerald-400 text-slate-900 hover:shadow-lg hover:shadow-emerald-500/25 border border-emerald-400/50 transition-all transform active:scale-[0.99]"
                >
                  Calculate Visibility Score <ChevronRight className="ml-2 w-5 h-5" />
                </button>
            )}
        </div>
        
        {!isLoading && (
          <div className="text-center mt-4">
            <p className="flex items-center justify-center text-[10px] text-slate-400 dark:text-slate-500 font-mono leading-tight max-w-md mx-auto mb-1">
              <Lock className="w-3 h-3 mr-1" />
              Your data is stored securely and used to calculate your visibility score and help us identify future opportunities for you. We do not sell your data, and it is only used within Warubi Sports.
            </p>
          </div>
        )}
      </div>
    </form>
  );
};

export default PlayerInputForm;