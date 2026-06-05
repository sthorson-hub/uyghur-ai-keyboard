import React, { useState, useEffect, useRef } from 'react';
import * as d3 from 'd3';
import { getFeedbackHistory } from '../services/geminiService';
import { FeedbackPayload, FeedbackType } from '../types';
import { Sparkles, Brain, Cpu, BookOpen, Compass, Info, RefreshCw, HelpCircle } from 'lucide-react';

interface LinguisticNode extends d3.SimulationNodeDatum {
  id: string;
  label: string;
  labelEn: string;
  category: 'root' | 'category' | 'noun' | 'verb' | 'phonology' | 'ai-learned';
  description: string;
  examples: string[];
  uyghurScript?: string;
  confidence: number;
}

interface LinguisticLink extends d3.SimulationLinkDatum<LinguisticNode> {
  source: string | LinguisticNode;
  target: string | LinguisticNode;
  relationType: string;
}

const STATIC_NODES: LinguisticNode[] = [
  {
    id: 'uyghur_root',
    label: 'ئۇيغۇر تىلى گرامماتىكىسى',
    labelEn: 'Uyghur Grammar Map',
    category: 'root',
    description: 'The core nexus of Uyghur morphology. Centralized hub mapping structural relationships and generative sound laws.',
    examples: ['ئۇيغۇر تىلى (The Uyghur Language)', 'Agglutinative structure where stems attach multiple suffixes.'],
    confidence: 100
  },
  // Categories
  {
    id: 'noun_category',
    label: 'ئىسىم تۈركۈمى',
    labelEn: 'Noun Inflection',
    category: 'category',
    description: 'Sub-system governing noun declension, including pluralization, possessive pronouns, and six semantic case suffixes.',
    examples: ['كىتاب + لار -> كىتابلار (Books)', 'قەلەم +ىم -> قەلىمىم (My pen)'],
    confidence: 98
  },
  {
    id: 'verb_category',
    label: 'پېئىل تۈركۈمى',
    labelEn: 'Verb Conjugation',
    category: 'category',
    description: 'Rules for verb structure, encompassing structural aspects, conditional moods, active/passive voice, and temporal tenses.',
    examples: ['بار + مىدىم -> بارمىدۇم (I did not go)', 'ئوقۇ + ۋاتىدۇ -> ئوقۇۋاتىدۇ (Is reading)'],
    confidence: 96
  },
  {
    id: 'phonology_category',
    label: 'تاۋۇش قائىدىلىرى',
    labelEn: 'Phonological Laws',
    category: 'category',
    description: 'The morphophonemic rules. Triggers automated sound mutations (vowel raising, voicing) of roots when suffixes affix.',
    examples: ['بالا + م -> بالىم (My child)', 'يۈرەك + ئىم -> يۈرىكىم (My heart)'],
    confidence: 99
  },
  {
    id: 'ai_discovered_category',
    label: 'تەكلىپ ۋە ئەكىس تەسىر',
    labelEn: 'AI Learned Preferences',
    category: 'category',
    description: 'Real-time contextual relationships and lexicon priorities optimized via user feed-forward signals and local usage.',
    examples: ['Adapting dialect choice based on correction log.', 'Continuous alignment with elegant local stylistics.'],
    confidence: 90
  },
  // Noun Leaves
  {
    id: 'noun_vowel_harmony',
    label: 'ئاھاڭداشلىق قائىدىسى',
    labelEn: 'Vowel Harmony',
    category: 'noun',
    description: 'Classic Turkic vowel harmony. Suffixes harmonize with the root. Back-vowel roots take back suffixes (-لار / -تا); front-vowel roots take front suffixes (-لەر / -تە).',
    examples: ['ياخشى (good) + لار -> ياخشىلار (the good ones)', 'مەكتەپ (school) + لەر -> مەكتەپلەر (schools)'],
    confidence: 98
  },
  {
    id: 'noun_cases',
    label: 'كېلىش قائىدىلىرى',
    labelEn: 'The 6 Case Suffixes',
    category: 'noun',
    description: 'Case markers establishing sentence roles. Includes Nominative (Ø), Genitive (-نىڭ/ning), Dative/Directive (-غا/gha, -قا/qa), Accusative (-نى/ni), Locative (-دا/da), and Ablative (-تىن/tin).',
    examples: ['شەھەر (city) + دە -> شەھەردە (in the city)', 'يۇرت (homeland) + تىن -> يۇرتتىن (from the homeland)'],
    confidence: 95
  },
  {
    id: 'noun_possessives',
    label: 'تەۋەلىك قوشۇمچىلىرى',
    labelEn: 'Possessive Inflection',
    category: 'noun',
    description: 'Suffixes denoting possession based on person. Suffixes change depending on whether the root ends in a vowel or consonant.',
    examples: ['ئاتا (father) + م -> اتام (my father)', 'قېرىنداش (sibling) + ئىڭىز -> قېرىندىشىڭىز (your sibling)'],
    confidence: 97
  },
  // Verb Leaves
  {
    id: 'verb_tense',
    label: 'پېئىل زامانلىرى',
    labelEn: 'Aspect & Temporal Tenses',
    category: 'verb',
    description: 'Conjugations mapping actions across time: Past (concluded, -دى/-تى), Present-Future (-ىدۇ / -ىدى / -ماقچى), and Present Continuous (-ۋاتىدۇ).',
    examples: ['ياز (write) + دىم -> يازدىم (I wrote)', 'كەل (come) + ئىمەن -> كېلىمەن (I will come)'],
    confidence: 94
  },
  {
    id: 'verb_voices',
    label: 'پېئىل نىسبەتلىرى',
    labelEn: 'Voice & Causativity',
    category: 'verb',
    description: 'Modifies verb agency. Includes Passive (-ىل / -ىن), Causative (-دۇر / -قۇز / -ت), and Mutual/Cooperative (-ىش).',
    examples: ['ئۆگەن (learn) + ت -> ئۆگەتتى (taught / made learn)', 'كۆر (see) + ئۇش -> كۆرۈشتى (they met / saw each other)'],
    confidence: 92
  },
  // Phonology Leaves
  {
    id: 'phonology_vowel_raising',
    label: 'تاۋۇش نۆۋەتلىشىشى',
    labelEn: 'Vowel Raising',
    category: 'phonology',
    description: 'The defining phonemic shift of Uyghur: wide low vowels "a" (ئا) and "e" (ئە) rise to high vowels "i" (ئى) or "e" (ې) in unstressed open syllables when followed by a suffix.',
    examples: ['بالا (child) + لار -> بالىلار (children)', 'ئانا (mother) + يىڭىز -> ئانىڭىز (your mother)', 'باش (head) + ئى -> بېشى (his head)'],
    confidence: 99
  },
  {
    id: 'phonology_voicing',
    label: 'تاۋۇش جاراڭلىشىشى',
    labelEn: 'Consonant Voicing',
    category: 'phonology',
    description: 'Root-final voiceless stops "q" (ق) and "k" (ك) undergo lenition/voicing to voiced fricatives or stops "gh" (غ) and "g" (گ) when followed by a vowel-initial suffix.',
    examples: ['ياراق (weapon) + ئىم -> يارىغىم (my weapon)', 'ئېشەك (donkey) + ئى -> ئېشىگى (his donkey)'],
    confidence: 96
  },
  {
    id: 'phonology_assimilation',
    label: 'تاۋۇش چۈشۈپ قېلىش',
    labelEn: 'Consonant Elision',
    category: 'phonology',
    description: 'Certain consonants or vowels are omitted or assimilated to simplify pronunciation under fast articulation.',
    examples: ['سېرىق (yellow) + غۇچ -> سېرىقچە (yellowish)', 'بېرىپ (going) + كەلدى -> بېرىپ كەلدى (visited)'],
    confidence: 91
  }
];

const STATIC_LINKS: LinguisticLink[] = [
  { source: 'uyghur_root', target: 'noun_category', relationType: 'morphology' },
  { source: 'uyghur_root', target: 'verb_category', relationType: 'morphology' },
  { source: 'uyghur_root', target: 'phonology_category', relationType: 'phonological_laws' },
  { source: 'uyghur_root', target: 'ai_discovered_category', relationType: 'machine_learning' },

  // Noun Branches
  { source: 'noun_category', target: 'noun_vowel_harmony', relationType: 'applies_to' },
  { source: 'noun_category', target: 'noun_cases', relationType: 'applies_to' },
  { source: 'noun_category', target: 'noun_possessives', relationType: 'applies_to' },

  // Verb Branches
  { source: 'verb_category', target: 'verb_tense', relationType: 'applies_to' },
  { source: 'verb_category', target: 'verb_voices', relationType: 'applies_to' },

  // Phonology Connections
  { source: 'phonology_category', target: 'phonology_vowel_raising', relationType: 'governs' },
  { source: 'phonology_category', target: 'phonology_voicing', relationType: 'governs' },
  { source: 'phonology_category', target: 'phonology_assimilation', relationType: 'governs' },

  // Interaction cross-link for multi-category logic (vowel raising happens upon affixing cases/possessives)
  { source: 'noun_possessives', target: 'phonology_vowel_raising', relationType: 'triggers_rules' },
  { source: 'noun_possessives', target: 'phonology_voicing', relationType: 'triggers_rules' }
];

export const LinguisticVisualizer: React.FC = () => {
  const [nodes, setNodes] = useState<LinguisticNode[]>(STATIC_NODES);
  const [links, setLinks] = useState<LinguisticLink[]>(STATIC_LINKS);
  const [selectedNode, setSelectedNode] = useState<LinguisticNode | null>(STATIC_NODES[0]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'noun' | 'verb' | 'phonology' | 'ai-learned'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const simulationRef = useRef<d3.Simulation<LinguisticNode, undefined> | null>(null);

  // Hook to reload feedback history and enrich visualization nodes dynamically
  useEffect(() => {
    try {
      const history = getFeedbackHistory();
      const positives = history.filter(h => h.type === FeedbackType.POSITIVE).slice(0, 8);
      
      const newNodes = [...STATIC_NODES];
      const newLinks = [...STATIC_LINKS];

      positives.forEach((item, index) => {
        const learnedId = `ai_learned_${index}`;
        // Clean feedback suggestion text for node labels
        let cleanText = item.suggestionText;
        if (cleanText.length > 20) {
          cleanText = cleanText.substring(0, 18) + '...';
        }

        newNodes.push({
          id: learnedId,
          label: cleanText,
          labelEn: `Discovered Word`,
          category: 'ai-learned',
          description: `AI adapted this expression on ${new Date(item.timestamp).toLocaleDateString()} following positive correction feedback. High semantic alignment with user stylistic patterns.`,
          examples: [
            `User typed: "${item.originalInput}"`,
            `AI refined to: "${item.suggestionText}"`
          ],
          confidence: item.type === FeedbackType.POSITIVE ? 95 : 75
        });

        newLinks.push({
          source: 'ai_discovered_category',
          target: learnedId,
          relationType: 'adapts_style'
        });

        // If suggestion corresponds to a verb/noun or phonetic rule, cross-link it!
        if (item.suggestionText.includes('لار') || item.suggestionText.includes('لەر')) {
          newLinks.push({
            source: 'noun_vowel_harmony',
            target: learnedId,
            relationType: 'exemplifies'
          });
        }
        if (item.originalInput.slice(-1) === 'ا' || item.originalInput.slice(-1) === 'ە') {
          newLinks.push({
            source: 'phonology_vowel_raising',
            target: learnedId,
            relationType: 'exemplifies'
          });
        }
      });

      setNodes(newNodes);
      setLinks(newLinks);
      
      // Auto select the first node
      setSelectedNode(newNodes[0]);
    } catch (e) {
      console.error("Failed to parse history into nodes", e);
    }
  }, []);

  // Filter and search
  const filteredNodes = nodes.filter(node => {
    const matchesFilter = activeFilter === 'all' || 
      (activeFilter === 'noun' && (node.category === 'noun' || node.id === 'noun_category')) ||
      (activeFilter === 'verb' && (node.category === 'verb' || node.id === 'verb_category')) ||
      (activeFilter === 'phonology' && (node.category === 'phonology' || node.id === 'phonology_category')) ||
      (activeFilter === 'ai-learned' && (node.category === 'ai-learned' || node.id === 'ai_discovered_category' || node.id === 'uyghur_root'));
      
    const matchesSearch = searchQuery === '' || 
      node.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
      node.labelEn.toLowerCase().includes(searchQuery.toLowerCase()) ||
      node.description.toLowerCase().includes(searchQuery.toLowerCase());

    return matchesFilter && matchesSearch;
  });

  const filteredNodeIds = new Set(filteredNodes.map(n => n.id));

  const filteredLinks = links.filter(link => {
    const sId = typeof link.source === 'string' ? link.source : (link.source as LinguisticNode).id;
    const tId = typeof link.target === 'string' ? link.target : (link.target as LinguisticNode).id;
    return filteredNodeIds.has(sId) && filteredNodeIds.has(tId);
  });

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const width = containerRef.current.clientWidth || 600;
    const height = 450;

    // Clear previous SVG contents
    const svgElement = d3.select(svgRef.current);
    svgElement.selectAll('*').remove();

    // Map the current visible/filtered nodes, maintaining references to prevent breaking positions
    const renderNodes: LinguisticNode[] = filteredNodes.map(n => ({ ...n }));
    const renderNodeMap = new Map(renderNodes.map(n => [n.id, n]));

    const renderLinks = filteredLinks.map(l => {
      const sId = typeof l.source === 'string' ? l.source : (l.source as LinguisticNode).id;
      const tId = typeof l.target === 'string' ? l.target : (l.target as LinguisticNode).id;
      return {
        source: renderNodeMap.get(sId)!,
        target: renderNodeMap.get(tId)!,
        relationType: l.relationType
      };
    }).filter(link => link.source && link.target);

    // Main layout container with zoom
    const zoomGroup = svgElement.append('g').attr('class', 'zoom-group');

    // Setup zoom
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.5, 2])
      .on('zoom', (event) => {
        zoomGroup.attr('transform', event.transform);
      });

    svgElement.call(zoom);

    // Forces setup
    const simulation = d3.forceSimulation<LinguisticNode>(renderNodes)
      .force('link', d3.forceLink<LinguisticNode, any>(renderLinks)
        .id((d: any) => d.id)
        .distance((d: any) => {
          if (d.source.category === 'root' || d.target.category === 'root') return 120;
          if (d.source.category === 'category' || d.target.category === 'category') return 80;
          return 55;
        })
      )
      .force('charge', d3.forceManyBody().strength(-180))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collide', d3.forceCollide().radius(35));

    simulationRef.current = simulation;

    // Draw Links
    const linkElements = zoomGroup.append('g')
      .attr('class', 'links')
      .selectAll('line')
      .data(renderLinks)
      .enter()
      .append('line')
      .attr('stroke', '#E2E8F0')
      .attr('stroke-width', (d: any) => {
        if (d.relationType === 'morphology' || d.relationType === 'phonological_laws') return 3;
        return 1.5;
      })
      .attr('stroke-dasharray', (d: any) => {
        if (d.relationType === 'triggers_rules' || d.relationType === 'exemplifies') return '4,4';
        return 'none';
      });

    // Draw Nodes Group
    const nodeElements = zoomGroup.append('g')
      .attr('class', 'nodes')
      .selectAll<SVGGElement, LinguisticNode>('g')
      .data(renderNodes)
      .enter()
      .append('g')
      .attr('class', 'node-group')
      .attr('cursor', 'grab')
      .on('click', (event, d) => {
        setSelectedNode(nodes.find(n => n.id === d.id) || null);
      })
      .call(d3.drag<SVGGElement, LinguisticNode>()
        .on('start', (event, d) => {
          if (!event.active) simulation.alphaTarget(0.3).restart();
          d.fx = d.x;
          d.fy = d.y;
        })
        .on('drag', (event, d) => {
          d.fx = event.x;
          d.fy = event.y;
        })
        .on('end', (event, d) => {
          if (!event.active) simulation.alphaTarget(0);
          d.fx = null;
          d.fy = null;
        })
      );

    // Node glyph structure
    nodeElements.append('circle')
      .attr('r', d => {
        if (d.category === 'root') return 24;
        if (d.category === 'category') return 18;
        return 13;
      })
      .attr('fill', d => {
        if (d.category === 'root') return '#4F46E5'; // indigo-600
        if (d.category === 'category') {
          if (d.id === 'noun_category') return '#6366F1'; // indigo-500
          if (d.id === 'verb_category') return '#8B5CF6'; // violet-500
          if (d.id === 'phonology_category') return '#10B981'; // emerald-500
          return '#EC4899'; // pink-500
        }
        if (d.category === 'noun') return '#EEF2FF';
        if (d.category === 'verb') return '#F5F3FF';
        if (d.category === 'phonology') return '#ECFDF5';
        return '#FFF1F2'; // ai-learned
      })
      .attr('stroke', d => {
        if (d.category === 'root') return '#312E81';
        if (d.category === 'category') {
          if (d.id === 'noun_category') return '#4338CA';
          if (d.id === 'verb_category') return '#6D28D9';
          if (d.id === 'phonology_category') return '#047857';
          return '#BE185D';
        }
        if (d.category === 'noun') return '#818CF8';
        if (d.category === 'verb') return '#A78BFA';
        if (d.category === 'phonology') return '#34D399';
        return '#FDA4AF';
      })
      .attr('stroke-width', d => d.category === 'root' || d.category === 'category' ? 3 : 2);

    // Add visual indicator for the active selected node
    nodeElements.filter(d => selectedNode?.id === d.id)
      .append('circle')
      .attr('r', d => {
        if (d.category === 'root') return 29;
        if (d.category === 'category') return 23;
        return 18;
      })
      .attr('fill', 'none')
      .attr('stroke', '#6366F1')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '3,3')
      .attr('class', 'selected-ring')
      .style('animation', 'spin 12s linear infinite');

    // Add Centralized Icons/symbols inside categories
    nodeElements.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '.3em')
      .attr('font-size', d => d.category === 'root' ? '12px' : '9px')
      .attr('font-weight', 'black')
      .attr('fill', d => d.category === 'root' || d.category === 'category' ? '#FFFFFF' : '#334155')
      .text(d => {
        if (d.category === 'root') return 'ئۇ';
        if (d.id === 'noun_category') return 'N';
        if (d.id === 'verb_category') return 'V';
        if (d.id === 'phonology_category') return 'Φ';
        if (d.id === 'ai_discovered_category') return 'AI';
        
        // Suffix summaries for leaves
        if (d.id === 'noun_vowel_harmony') return 'لەر';
        if (d.id === 'noun_cases') return 'دا';
        if (d.id === 'noun_possessives') return 'ىم';
        if (d.id === 'verb_tense') return 'دۇ';
        if (d.id === 'verb_voices') return 'ىل';
        if (d.id === 'phonology_vowel_raising') return 'ئا';
        if (d.id === 'phonology_voicing') return 'ك';
        if (d.id === 'phonology_assimilation') return 'م';
        return '★';
      });

    // Node labels (Uyghur + English sublabel)
    const labelGroup = nodeElements.append('g')
      .attr('transform', 'translate(0, 24)');

    // Uyghur Script label
    labelGroup.append('text')
      .attr('text-anchor', 'middle')
      .attr('dir', 'rtl')
      .attr('class', 'font-uyghur tracking-normal h-4 text-xs font-bold')
      .attr('fill', '#1E293B')
      .text(d => d.label);

    // English Sub-title Label
    labelGroup.append('text')
      .attr('text-anchor', 'middle')
      .attr('dy', '14px')
      .attr('font-size', '8px')
      .attr('fill', '#94A3B8')
      .attr('font-weight', '500')
      .text(d => d.labelEn);

    // Simulation ticks to animate spring motion
    simulation.on('tick', () => {
      linkElements
        .attr('x1', (d: any) => d.source.x)
        .attr('y1', (d: any) => d.source.y)
        .attr('x2', (d: any) => d.target.x)
        .attr('y2', (d: any) => d.target.y);

      nodeElements
        .attr('transform', (d: any) => `translate(${d.x}, ${d.y})`);
    });

    return () => {
      simulation.stop();
    };
  }, [filteredNodes, filteredLinks, selectedNode]);

  return (
    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-xl shadow-slate-200/50 p-6 md:p-8 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1 px-2.5 bg-indigo-50 border border-indigo-100 rounded-lg text-[9px] font-black text-indigo-600 uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
              <Brain className="w-3 h-3" /> Cognitive Graph
            </span>
            <span className="p-1 px-2.5 bg-rose-50 border border-rose-100 rounded-lg text-[9px] font-black text-rose-600 uppercase tracking-wider flex items-center gap-1.5 shadow-sm">
              <Cpu className="w-3 h-3" /> AI Core
            </span>
          </div>
          <h3 className="text-xl font-black text-slate-800 font-uyghur tracking-tight mt-2 text-right md:text-left" dir="rtl">
            لىنگىۋىستىكىلىق مۇناسىۋەتلەر خەرىتىسى
          </h3>
          <p className="text-slate-500 text-xs font-medium mt-1">
            Explore the morphology rules & phonetic structures automatically analyzed by the digital scholar.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap gap-1.5 items-center w-full md:w-auto">
          <button
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
              activeFilter === 'all'
                ? 'bg-slate-900 text-white shadow-md'
                : 'bg-slate-50 text-slate-500 hover:bg-slate-100'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setActiveFilter('noun')}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
              activeFilter === 'noun'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'bg-indigo-50 text-indigo-600 hover:bg-indigo-100/50'
            }`}
          >
            Nouns
          </button>
          <button
            onClick={() => setActiveFilter('verb')}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
              activeFilter === 'verb'
                ? 'bg-violet-600 text-white shadow-md'
                : 'bg-violet-50 text-violet-600 hover:bg-violet-100/50'
            }`}
          >
            Verbs
          </button>
          <button
            onClick={() => setActiveFilter('phonology')}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
              activeFilter === 'phonology'
                ? 'bg-emerald-600 text-white shadow-md'
                : 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100/50'
            }`}
          >
            Phonology
          </button>
          <button
            onClick={() => setActiveFilter('ai-learned')}
            className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all ${
              activeFilter === 'ai-learned'
                ? 'bg-rose-600 text-white shadow-md'
                : 'bg-rose-50 text-rose-600 hover:bg-rose-100/50'
            }`}
          >
            AI Adapts
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Dynamic Force Graph Viewport */}
        <div 
          ref={containerRef}
          className="lg:col-span-8 bg-slate-50/50 rounded-3xl border border-slate-100/80 overflow-hidden relative min-h-[350px] md:min-h-[450px] flex items-center justify-center group"
        >
          <div className="absolute top-4 left-4 z-10 flex gap-2">
            <div className="px-2.5 py-1 bg-white/90 backdrop-blur-md rounded-xl text-[9px] font-black uppercase tracking-wider border border-slate-100 shadow-sm text-slate-500">
              🖱️ Drag / Zoom / Scroll
            </div>
          </div>

          <div className="absolute bottom-4 left-4 z-10 text-[9px] text-slate-400 font-medium">
            *Spring physics auto-organizes relationships
          </div>

          <svg 
            ref={svgRef}
            className="w-full h-[450px]"
            style={{ minHeight: '430px' }}
          />
        </div>

        {/* Selected Pattern Detective Side Drawer */}
        <div className="lg:col-span-4 flex flex-col justify-between">
          <div className="bg-slate-50/60 p-6 rounded-3xl border border-slate-100/80 h-full flex flex-col justify-between">
            {selectedNode ? (
              <div className="space-y-5">
                {/* Node visual title */}
                <div className="border-b border-slate-100 pb-4">
                  <div className="flex justify-between items-center mb-1.5">
                    <span className={`px-2.5 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${
                      selectedNode.category === 'root' ? 'bg-indigo-100 text-indigo-700' :
                      selectedNode.category === 'category' ? 'bg-slate-200 text-slate-700' :
                      selectedNode.category === 'noun' ? 'bg-indigo-50 text-indigo-600 border border-indigo-100' :
                      selectedNode.category === 'verb' ? 'bg-violet-50 text-violet-600 border border-violet-100' :
                      selectedNode.category === 'phonology' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                      'bg-rose-50 text-rose-700 border border-rose-100'
                    }`}>
                      {selectedNode.category}
                    </span>
                    <div className="flex items-center gap-1 font-mono text-[9px] font-bold text-slate-400">
                      AI CONFIDENCE: <span className="text-slate-700 font-bold">{selectedNode.confidence || 0}%</span>
                    </div>
                  </div>
                  <h4 className="text-2xl font-black text-slate-900 font-uyghur mt-1.5 leading-snug" dir="rtl">
                    {selectedNode.label}
                  </h4>
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                    {selectedNode.labelEn}
                  </p>
                </div>

                {/* Suffix Description */}
                <div>
                  <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-400 mb-1 flex items-center gap-1">
                    <BookOpen className="w-3_5 h-3.5" /> Logical Rule Breakdown
                  </h5>
                  <p className="text-xs text-slate-600 leading-relaxed font-semibold font-sans">
                    {selectedNode.description}
                  </p>
                </div>

                {/* Formulaic Practice Cases */}
                {selectedNode.examples && selectedNode.examples.length > 0 && (
                  <div className="space-y-2 pt-2">
                    <h5 className="text-[10px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> Discovered Formula Examples
                    </h5>
                    <div className="space-y-1.5">
                      {selectedNode.examples.map((ex, i) => (
                        <div 
                          key={i} 
                          className="bg-white px-4 py-2.5 rounded-2xl border border-slate-100 text-xs font-semibold text-slate-700 flex justify-between items-center transition-all hover:translate-x-1 shadow-sm"
                        >
                          <span className="text-[9px] font-black uppercase text-indigo-400 shrink-0">CASE {i + 1}</span>
                          <span className="font-uyghur text-right text-sm text-slate-800" dir="rtl">
                            {ex}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <HelpCircle className="w-12 h-12 text-slate-350 stroke-1 mb-3" />
                <p className="text-sm font-bold text-slate-400">Click a pattern node inside the springboard graph to audit its grammar dynamics and morphological logs.</p>
              </div>
            )}

            {/* Adaptive Insights message */}
            <div className="mt-8 p-4 bg-white rounded-2xl border border-slate-100 shadow-sm flex items-start gap-3">
              <span className="text-indigo-500 text-base shrink-0 mt-0.5">💡</span>
              <p className="text-[10px] text-slate-500 leading-normal font-sans font-medium">
                The AI structures this neural grammar layout by auditing standard morphology handbooks combined with corrections validated in your **Recent Study Notes**.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
