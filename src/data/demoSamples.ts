import {
  chunkTextIntoMicroCards,
  estimateReadingMinutes,
} from "@/lib/textChunker";
import type { ReaderDocument } from "@/types/reader";

const NEURO_TEXT = `Working memory acts as the brain's active scratchpad, temporarily holding and manipulating information needed for reasoning, comprehension, and complex problem solving. Unlike long-term storage, working memory has a strictly limited capacity that is vulnerable to distraction and cognitive overload.

Within the prefrontal cortex, networks of pyramidal neurons sustain persistent electrical firing even after a stimulus disappears from view. This sustained neural activity relies on balanced dopaminergic modulation, which tunes the signal-to-noise ratio across cortical microcircuits so relevant details stand out from background noise.

When information is rehearsed or emotionally salient, repeated co-activation strengthens connections between neurons through long-term potentiation. At the molecular level, NMDA receptors act as coincidence detectors, allowing calcium ions to enter the postsynaptic spine only when presynaptic glutamate release coincides with strong postsynaptic depolarization.

Over hours of consolidation, especially during slow-wave sleep, fragile prefrontal traces are transferred and stabilized across distributed neocortical networks. Understanding these mechanisms helps educators design chunked, low-clutter learning materials that respect biological cognitive load limits rather than overwhelming them.`;

const HISTORY_TEXT = `Before the 1450s, European books were painstakingly copied by hand in monastic scriptoria, making every manuscript an expensive luxury item. A single volume could require months of skilled labor, restricting scholarly debate to tiny monastic and university elites.

Johannes Gutenberg's movable metal type transformed this bottleneck by combining oil-based ink, a durable lead-tin-antimony alloy, and an adapted agricultural screw press. Instead of carving an entire wooden page block, printers could rearrange reusable letter molds in hours and produce hundreds of identical folios in days.

Rapidly falling book prices fueled vernacular literacy across cities, shifting knowledge out of Latin-only cloisters into everyday German, French, English, and Italian. Broadsides and short pamphlets accelerated public controversies during the Reformation, creating Europe's first mass-mediated political sphere.

Equally transformative was the Republic of Letters, an international network of astronomers, physicians, and natural philosophers who compared printed tables and corrected errors across borders. Reliable standardization of diagrams and astronomical charts laid the institutional foundation for modern peer-reviewed science.`;

const TECH_TEXT = `Distributed systems frequently need multiple independent servers to agree on a shared sequence of state transitions even when machines crash or network packets arrive late. The Raft consensus algorithm solves this challenge by decomposing consensus into three clear subproblems: leader election, log replication, and safety.

Every cluster node starts as a follower and expects periodic heartbeat messages from a healthy leader. If a follower's randomized election timeout expires without hearing a heartbeat, it increments the current term, transitions to a candidate state, and requests votes from peers to secure a strict majority quorum.

Once elected, the leader handles all client writes by appending each command as an entry in its local log and broadcasting AppendEntries requests to followers. An entry is considered committed only after a majority quorum confirms it on stable storage, ensuring durability even if minority nodes fail later.

To prevent split-brain scenarios where two servers simultaneously act as leaders, Raft enforces strict term checks and log-completeness rules during voting. If a partitioned old leader reconnects with a lower term, it immediately steps down to follower, preserving linearizable state machine safety across the entire cluster.`;

function buildDemo(
  partial: Omit<ReaderDocument, "cards" | "readingTimeMinutes">
): ReaderDocument {
  return {
    ...partial,
    readingTimeMinutes: estimateReadingMinutes(partial.content),
    cards: chunkTextIntoMicroCards(partial.content, 2),
  };
}

export const DEMO_SAMPLES: ReaderDocument[] = [
  buildDemo({
    id: "neuroscience-working-memory",
    title: "Synaptic Plasticity & Working Memory",
    category: "Neuroscience",
    summary:
      "How the prefrontal cortex sustains attention, tunes dopamine signals, and consolidates fragile memories into lasting knowledge.",
    content: NEURO_TEXT,
    quizzes: [
      {
        id: "neuro-q1",
        afterCardIndex: 2,
        question:
          "What role does dopaminergic modulation play in the prefrontal cortex?",
        options: [
          "It erases short-term memories immediately after reading",
          "It tunes the signal-to-noise ratio so relevant details stand out",
          "It replaces all electrical activity with passive diffusion",
        ],
        correctIndex: 1,
        explanation:
          "Balanced dopamine signaling sharpens relevant neural firing while suppressing background distraction.",
      },
      {
        id: "neuro-q2",
        afterCardIndex: 5,
        question:
          "Why are NMDA receptors described as coincidence detectors during learning?",
        options: [
          "They activate only when presynaptic glutamate and postsynaptic depolarization happen together",
          "They fire randomly during deep sleep without any stimulus",
          "They block calcium ions whenever information is rehearsed",
        ],
        correctIndex: 0,
        explanation:
          "NMDA receptors require simultaneous glutamate binding and membrane depolarization to open calcium channels and trigger long-term potentiation.",
      },
    ],
    conceptMap: {
      title: "Working Memory & Synaptic Plasticity",
      nodes: [
        {
          id: "wm",
          label: "Working Memory",
          category: "core",
          summary:
            "Active mental scratchpad with limited capacity for reasoning and comprehension.",
          x: 450,
          y: 260,
        },
        {
          id: "pfc",
          label: "Prefrontal Cortex",
          category: "mechanism",
          summary:
            "Sustains persistent firing of pyramidal neurons even after a stimulus disappears.",
          x: 200,
          y: 130,
        },
        {
          id: "dopamine",
          label: "Dopaminergic Modulation",
          category: "mechanism",
          summary:
            "Tunes signal-to-noise ratio so target information resists distraction.",
          x: 170,
          y: 385,
        },
        {
          id: "ltp",
          label: "Long-Term Potentiation",
          category: "outcome",
          summary:
            "Strengthens synaptic connections through repeated co-activation.",
          x: 705,
          y: 130,
        },
        {
          id: "nmda",
          label: "NMDA Receptors",
          category: "mechanism",
          summary:
            "Coincidence detectors allowing calcium entry when pre- and post-synaptic signals align.",
          x: 730,
          y: 310,
        },
        {
          id: "sleep",
          label: "Slow-Wave Sleep",
          category: "outcome",
          summary:
            "Consolidates fragile prefrontal traces into distributed neocortical networks.",
          x: 465,
          y: 445,
        },
        {
          id: "cogload",
          label: "Cognitive Load",
          category: "example",
          summary:
            "Chunked, low-clutter design prevents overloading limited working memory.",
          x: 450,
          y: 80,
        },
      ],
      edges: [
        { id: "e1", source: "pfc", target: "wm", label: "sustains" },
        { id: "e2", source: "dopamine", target: "pfc", label: "sharpens" },
        { id: "e3", source: "wm", target: "ltp", label: "rehearsal triggers" },
        { id: "e4", source: "nmda", target: "ltp", label: "gates calcium for" },
        { id: "e5", source: "ltp", target: "sleep", label: "stabilizes in" },
        { id: "e6", source: "cogload", target: "wm", label: "constrains" },
      ],
    },
    glossary: {
      "working memory": {
        term: "Working Memory",
        eli12:
          "Think of working memory like a small sticky note in your brain. It holds a few ideas for a short time while you solve a problem, before they either fade away or get saved for later.",
        translations: {
          Spanish: "Memoria de trabajo",
          French: "Mémoire de travail",
          German: "Arbeitsgedächtnis",
          Russian: "Рабочая память",
          Mandarin: "工作记忆",
          Arabic: "الذاكرة العاملة",
        },
      },
      "cognitive overload": {
        term: "Cognitive Overload",
        eli12:
          "When too much complicated information hits your brain at once, your mental sticky note runs out of space and it becomes hard to focus.",
        translations: {
          Spanish: "Sobrecarga cognitiva",
          French: "Surcharge cognitive",
          German: "Kognitive Überlastung",
          Russian: "Когнитивная перегрузка",
          Mandarin: "认知超载",
          Arabic: "الحمل المعرفي الزائد",
        },
      },
      "prefrontal cortex": {
        term: "Prefrontal Cortex",
        eli12:
          "The front control center of your brain right behind your forehead that helps you plan, pay attention, and ignore distractions.",
        translations: {
          Spanish: "Corteza prefrontal",
          French: "Cortex préfrontal",
          German: "Präfrontaler Kortex",
          Russian: "Префронтальная кора",
          Mandarin: "前额叶皮层",
          Arabic: "قشرة الفص الجبهي",
        },
      },
      "dopaminergic modulation": {
        term: "Dopaminergic Modulation",
        eli12:
          "Using the brain chemical dopamine like a volume knob—turning up important signals and turning down background noise.",
        translations: {
          Spanish: "Modulación dopaminérgica",
          French: "Modulation dopaminergique",
          German: "Dopaminerge Modulation",
          Russian: "Дофаминергическая модуляция",
          Mandarin: "多巴胺调节",
          Arabic: "التعديل الدوباميني",
        },
      },
      "long-term potentiation": {
        term: "Long-Term Potentiation",
        eli12:
          "The brain's way of paving a dirt path into a highway: the more two brain cells talk together, the stronger and faster their connection becomes.",
        translations: {
          Spanish: "Potenciación a largo plazo",
          French: "Potentialisation à long terme",
          German: "Langzeitpotenzierung",
          Russian: "Долговременная потенциация",
          Mandarin: "长时程增强",
          Arabic: "التقوية طويلة الأمد",
        },
      },
      "nmda receptors": {
        term: "NMDA Receptors",
        eli12:
          "Tiny smart gates on brain cells that only open when two signals arrive at the exact same moment, helping lock in a new memory.",
        translations: {
          Spanish: "Receptores NMDA",
          French: "Récepteurs NMDA",
          German: "NMDA-Rezeptoren",
          Russian: "NMDA-рецепторы",
          Mandarin: "NMDA受体",
          Arabic: "مستقبلات NMDA",
        },
      },
    },
  }),
  buildDemo({
    id: "history-printing-revolution",
    title: "The Printing Revolution & Epistemic Shifts",
    category: "History",
    summary:
      "How movable metal type lowered the cost of ideas, ignited vernacular literacy, and built Europe's scientific networks.",
    content: HISTORY_TEXT,
    quizzes: [
      {
        id: "hist-q1",
        afterCardIndex: 2,
        question:
          "What made Gutenberg's movable metal type dramatically faster than older printing methods?",
        options: [
          "Printers could rearrange reusable metal letter molds instead of carving full wooden pages",
          "Monks copied books twice as fast using new goose-quill pens",
          "It eliminated the need for ink and paper entirely",
        ],
        correctIndex: 0,
        explanation:
          "Reusable metal type molds meant layouts could be assembled in hours and reused for subsequent books.",
      },
      {
        id: "hist-q2",
        afterCardIndex: 5,
        question:
          "How did the Republic of Letters advance early modern science?",
        options: [
          "By banning all translations outside of Latin",
          "By connecting scholars across borders to compare printed data and correct errors",
          "By keeping astronomical charts secret inside royal palaces",
        ],
        correctIndex: 1,
        explanation:
          "Standardized printed tables let scientists across Europe verify observations and catch mistakes collaboratively.",
      },
    ],
    conceptMap: {
      title: "The Printing Revolution",
      nodes: [
        {
          id: "press",
          label: "Movable Metal Type",
          category: "core",
          summary:
            "Gutenberg's reusable alloy letter molds, oil ink, and screw press.",
          x: 450,
          y: 260,
        },
        {
          id: "scriptoria",
          label: "Monastic Scriptoria",
          category: "example",
          summary:
            "Hand-copied manuscripts that took months and kept books rare.",
          x: 170,
          y: 165,
        },
        {
          id: "cost",
          label: "Falling Book Prices",
          category: "mechanism",
          summary:
            "Mass production turned luxury manuscripts into affordable everyday print.",
          x: 195,
          y: 385,
        },
        {
          id: "vernacular",
          label: "Vernacular Literacy",
          category: "outcome",
          summary:
            "Books shifted from Latin into everyday German, French, English, and Italian.",
          x: 450,
          y: 445,
        },
        {
          id: "pamphlets",
          label: "Pamphlet Culture",
          category: "outcome",
          summary:
            "Short broadsides sparked rapid public political and religious debate.",
          x: 720,
          y: 375,
        },
        {
          id: "republic",
          label: "Republic of Letters",
          category: "outcome",
          summary:
            "Cross-border scholarly network sharing standardized diagrams and tables.",
          x: 700,
          y: 155,
        },
      ],
      edges: [
        { id: "h1", source: "press", target: "scriptoria", label: "disrupted" },
        { id: "h2", source: "press", target: "cost", label: "drove" },
        { id: "h3", source: "cost", target: "vernacular", label: "unlocked" },
        { id: "h4", source: "vernacular", target: "pamphlets", label: "fueled" },
        { id: "h5", source: "press", target: "republic", label: "enabled" },
      ],
    },
    glossary: {
      scriptoria: {
        term: "Scriptoria",
        eli12:
          "Quiet copying rooms in monasteries where scribes wrote every single book by hand before printing presses existed.",
        translations: {
          Spanish: "Scriptoria (salas de copistas)",
          French: "Scriptoria",
          German: "Skriptorien",
          Russian: "Скриптории",
          Mandarin: "抄写室",
          Arabic: "غرف النسخ",
        },
      },
      "movable metal type": {
        term: "Movable Metal Type",
        eli12:
          "Individual metal stamps for each letter of the alphabet that printers could snap together like LEGO bricks to print a page, then reuse for the next book.",
        translations: {
          Spanish: "Tipos móviles de metal",
          French: "Caractères mobiles en métal",
          German: "Bewegliche Metalllettern",
          Russian: "Подвижный металлический шрифт",
          Mandarin: "金属活字",
          Arabic: "الحروف المعدنية المتحركة",
        },
      },
      "vernacular literacy": {
        term: "Vernacular Literacy",
        eli12:
          "People learning to read in the everyday language they spoke at home—like English or German—instead of only Latin.",
        translations: {
          Spanish: "Alfabetización en lengua vernácula",
          French: "Alphabétisation en langue vernaculaire",
          German: "Volkssprachliche Alphabetisierung",
          Russian: "Грамотность на родном языке",
          Mandarin: "白话识字",
          Arabic: "محو الأمية باللغة المحلية",
        },
      },
      "republic of letters": {
        term: "Republic of Letters",
        eli12:
          "An early version of an international online community, where scientists mailed letters and printed books across countries to share discoveries.",
        translations: {
          Spanish: "República de las Letras",
          French: "République des Lettres",
          German: "Gelehrtenrepublik",
          Russian: "Республика учёных",
          Mandarin: "文人共和国",
          Arabic: "جمهورية الآداب",
        },
      },
    },
  }),
  buildDemo({
    id: "tech-raft-consensus",
    title: "Distributed Consensus & Raft Protocol",
    category: "Technical Docs",
    summary:
      "How server clusters elect a leader, replicate logs across a majority quorum, and prevent split-brain failures.",
    content: TECH_TEXT,
    quizzes: [
      {
        id: "tech-q1",
        afterCardIndex: 2,
        question:
          "What triggers a follower server in Raft to start a leader election?",
        options: [
          "Its randomized election timeout expires without receiving a heartbeat",
          "A client sends a read request to the cluster",
          "Every server votes simultaneously every millisecond",
        ],
        correctIndex: 0,
        explanation:
          "Randomized election timeouts prevent ties and only trigger an election when the leader stops sending heartbeats.",
      },
      {
        id: "tech-q2",
        afterCardIndex: 5,
        question:
          "When is a new log entry officially considered committed in Raft?",
        options: [
          "As soon as the leader receives the packet in memory",
          "After a majority quorum of nodes stores the entry",
          "Only when all 100% of cluster nodes are online at once",
        ],
        correctIndex: 1,
        explanation:
          "Requiring a majority quorum guarantees durability even if a minority of servers crash.",
      },
    ],
    conceptMap: {
      title: "Raft Distributed Consensus",
      nodes: [
        {
          id: "raft",
          label: "Raft Consensus",
          category: "core",
          summary:
            "Keeps multiple servers synchronized on one shared sequence of commands.",
          x: 450,
          y: 260,
        },
        {
          id: "election",
          label: "Leader Election",
          category: "mechanism",
          summary:
            "Followers become candidates when randomized heartbeat timeouts expire.",
          x: 190,
          y: 145,
        },
        {
          id: "quorum",
          label: "Majority Quorum",
          category: "mechanism",
          summary:
            "Strict >50% agreement needed to elect leaders and commit entries.",
          x: 185,
          y: 380,
        },
        {
          id: "replication",
          label: "Log Replication",
          category: "mechanism",
          summary:
            "Leader broadcasts AppendEntries to keep follower logs identical.",
          x: 710,
          y: 150,
        },
        {
          id: "splitbrain",
          label: "Split-Brain Prevention",
          category: "outcome",
          summary:
            "Term numbers force stale disconnected leaders to step down.",
          x: 710,
          y: 380,
        },
        {
          id: "safety",
          label: "State Machine Safety",
          category: "outcome",
          summary:
            "Every healthy server applies the exact same committed commands in order.",
          x: 450,
          y: 445,
        },
      ],
      edges: [
        { id: "r1", source: "raft", target: "election", label: "starts with" },
        { id: "r2", source: "election", target: "quorum", label: "requires" },
        { id: "r3", source: "raft", target: "replication", label: "runs" },
        { id: "r4", source: "replication", target: "quorum", label: "commits via" },
        { id: "r5", source: "quorum", target: "splitbrain", label: "prevents" },
        { id: "r6", source: "splitbrain", target: "safety", label: "guarantees" },
      ],
    },
    glossary: {
      "leader election": {
        term: "Leader Election",
        eli12:
          "Like picking one team captain when the old captain disconnects—computers vote for a single leader so nobody gives conflicting orders.",
        translations: {
          Spanish: "Elección de líder",
          French: "Élection du leader",
          German: "Leader-Wahl",
          Russian: "Выборы лидера",
          Mandarin: "领导者选举",
          Arabic: "انتخاب القائد",
        },
      },
      quorum: {
        term: "Majority Quorum",
        eli12:
          "More than half of the group agreeing. If 5 servers are in a team, at least 3 must say yes before a decision counts.",
        translations: {
          Spanish: "Quórum mayoritario",
          French: "Quorum majoritaire",
          German: "Mehrheitsquorum",
          Russian: "Кворум большинства",
          Mandarin: "多数法定人数",
          Arabic: "النصاب القانوني للأغلبية",
        },
      },
      "split-brain": {
        term: "Split-Brain",
        eli12:
          "A dangerous bug where a broken network tricks two servers into thinking they are both the boss at the same time.",
        translations: {
          Spanish: "Cerebro dividido (split-brain)",
          French: "Cerveau divisé (split-brain)",
          German: "Split-Brain-Zustand",
          Russian: "Расщепление мозга (split-brain)",
          Mandarin: "脑裂",
          Arabic: "انقسام الدماغ (Split-Brain)",
        },
      },
      heartbeat: {
        term: "Heartbeat",
        eli12:
          "A tiny periodic 'I am still alive!' ping sent by the leader server so followers don't panic and start a new election.",
        translations: {
          Spanish: "Latido (heartbeat)",
          French: "Battement de cœur (heartbeat)",
          German: "Heartbeat-Signal",
          Russian: "Сигнал активности (heartbeat)",
          Mandarin: "心跳信号",
          Arabic: "نبضة التواجد",
        },
      },
    },
  }),
];
