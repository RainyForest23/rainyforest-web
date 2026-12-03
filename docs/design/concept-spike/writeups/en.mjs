// The write-ups, in English. Every one answers the same eight questions, in this order.
// Text written with AI and not yet reviewed by the author carries a [Draft] tag: `draft.lead` and `draft.steps[n]`
// are set to false once the author has reviewed or rewritten that part.
import { p, ul, dl, treeOf, table, map } from "./shared.mjs";

export const STEPS = [
  ["Decision", "Whose decision does this help?"],
  ["Before", "How was it done before, in numbers?"],
  ["Ontology", "What are the objects, how are they related, what can be done to them?"],
  ["Smallest version", "What was the smallest version that worked, and what were the sub-problems?"],
  ["Trade-offs", "What were the options, and why this one?"],
  ["What broke", "What failed, and how was it fixed?"],
  ["Measured", "What was the result, and how do we know?"],
  ["Next", "What is the next version?"],
];

// the words around the write-up
export const UI = {
  lang: "en", draft: "[Draft]", draftTitle: "Written with AI. Not yet reviewed by the author.",
  draftNote: (tag, from) => `${tag} marks text written with AI from ${from}. The author has not reviewed it yet; the tag comes off a section once they have.`,
  crumb: "Experience", lanes: { Work: "Work", Research: "Research", Project: "Project" },
  visual: "Visual explanation →", visualPlanned: "Visual explanation: planned", visualNone: "Visual explanation: none",
  myPart: "My part.", all: "← All experience", next: (title) => `Next: ${title} →`, redone: (date) => `Re-decomposed on ${date}`,
  meta: { Kind: "Kind", Where: "Where", When: "When", Role: "Role" },
  empty: (names) => `This write-up is in progress. It will answer the same eight questions as the others: ${names}.`,
  footer: "A preview. The site is still being built.",
};

const ENERGY_MAP = {
  aria: "Objects and relations: a server has parts, each part is read by a measurement over an interval; a workload runs on the server, is given an allocation and does some usage during the interval.",
  edges: ["has", "read by", "runs on", "is given", "does", "during", "over"],
  boxes: [["Server", "one machine"], ["Part", "CPU · GPU · memory · …"], ["Measurement", "wall · RAPL · NVML"], ["Workload", "one tenant's program"], ["Allocation", "cores · memory · GPU share"], ["Usage", "CPU % · GPU % · bytes"], ["Interval", "the window counted"]],
  caption: "Objects and how they relate. The split is an action on a part: it takes that part's energy for an interval and divides it across workloads by that part's rule.",
};
const LOOP_MAP = {
  aria: "A loop: the camera gives points, points mark costmap cells, cells and the goal give a path, the path gives a command, the command is converted for the vehicle, and the vehicle's new pose changes what the camera sees.",
  edges: ["sees", "mark", "", "plan", "follow", "convert", "", "moves"],
  boxes: [["Camera", "3 stereo pairs"], ["Point", "where something is"], ["Costmap cell", "free or blocked"], ["Goal", "a place to reach"], ["Path", "drivable curve"], ["Command", "speed, turn rate"], ["Steering, spin", "what a car has"], ["Vehicle", "pose on the floor"]],
  caption: "One turn of the loop. It runs about 20 times a second, and nothing in it is a stored map.",
};
const LINE_MAP = {
  aria: "Objects and relations: a lecture is cut into clips, clips train a model version, the model writes subtitle lines, lines are made into outputs. A reviewer writes a reference; the reference feeds the dictionary of terms and the next round of training, and terms correct lines.",
  edges: ["cut into", "train", "writes", "made into", "writes", "feeds", "retrains", "correct"],
  boxes: [["Lecture", "one recording"], ["Clip", "an utterance + its text"], ["Model version", "Whisper + an adapter"], ["Subtitle line", "text + when"], ["Output", "subtitles · timeline · summary"], ["Term", "wrong form → right form"], ["Reference", "a reviewed subtitle file"], ["Reviewer", "checks and corrects"]],
  caption: "Objects and how they relate. The lower row is what makes the line improve: a reviewer's corrections become dictionary terms and training data.",
};

export const CONTENT = {
  "energy-cost-model": {
    title: "An energy cost model for AI workloads on shared servers",
    draft: { lead: true, from: "the paper and the public post", steps: [true, true, true, true, true, true, true, true] },   // set an entry to false once the author has reviewed or rewritten that part
    meta: [["Kind", "Research"], ["Where", "Ewha Womans University"], ["When", "Sep 2025 – Jun 2026, capstone and research"], ["Role", "Co-first author"], ["Built with", "Python, Intel RAPL, NVML, cgroup v2, a current clamp on the power cable"]],
    outcome: "A model that splits a shared server's measured energy between the workloads running on it. Checked against each workload measured alone, the split was within about 5 %. Published in <i>Mathematics</i> (MDPI, SCIE), 2026.",
    part: "Built the measurement stack, designed the split, and analysed the gap between billing by allocation and actual energy.",
    steps: [
      p("An operator runs many tenants' workloads on shared servers and has to decide what each one pays.",
        "Today the bill follows what was handed out: cores, memory, the type of GPU. This work supports a different decision: how much of a server's <b>energy</b> to charge to each workload when several run on it at once.",
        "The question matters now because energy has become a large part of what AI workloads cost to run."),
      p("Billing by allocation. Two workloads given the same 2 cores, 4 GB and 1 GPU pay the same.")
        + ul("Measured alone on that same slice, a ResNet workload drew 145 W above idle and a Node.js web server 14 W.",
          "Across the AI workloads tested, that is 4.8 to 10.5 times the web server.",
          "Run together in pairs, the gap was 4.7 to 11.0 times.")
        + p("Measuring each workload directly is not an option. Once two workloads share a machine, the meter at the wall gives one number for both.",
          "Earlier energy models mostly predict CPU power from how busy the CPU is. That leaves out the GPU, where AI workloads spend most of their energy, and it mishandles parts such as memory that draw power whether or not they are being used."),
      dl(["Server", "One physical machine. Its total energy is read at the wall."],
        ["Part", "CPU, GPU, memory, storage, and everything else (power supply loss, fans, the board). Each part has an idle energy and a measured energy."],
        ["Workload", "One tenant's program, running in its own slice of the server."],
        ["Allocation", "What a workload was given: cores, an amount of memory, a share of the GPU."],
        ["Usage", "What a workload did: how busy it kept the CPU and the GPU, how many bytes it read and wrote."],
        ["Interval", "The window of time over which energy is counted."],
        ["Measurement", "A reading of one part over one interval: the wall meter, the CPU's own energy counter (RAPL), the GPU's power interface (NVML), per-slice statistics (cgroup)."])
        + map("energy", ENERGY_MAP)
        + p("Actions: <b>measure</b> a part, <b>split</b> a part's energy across workloads by that part's rule, <b>sum</b> the parts for each workload, and <b>check</b> that the workloads plus the machine's own baseline add up to the wall reading."),
      p("One idle server and one workload. Measure the server idle, run the workload alone, subtract.",
        "That gives each workload's own energy. Later it is the reference the split is checked against.")
        + `<ul class="tree"><li>Split a shared server's energy between workloads
            <ul><li>Measure the whole machine<ul><li>A current clamp on the power cable, logged every second</li></ul></li>
            <li>Measure each part<ul><li>CPU from its energy counter</li><li>GPU from its power interface</li></ul></li>
            <li>Tell workloads apart<ul><li>One slice each: 2 cores, 4 GB, 1 GPU</li></ul></li>
            <li>Split each part by its own rule<ul><li>CPU, GPU, memory, storage</li></ul></li>
            <li>Check the split<ul><li>Workloads + baseline = wall reading</li><li>Share under sharing vs the workload alone</li></ul></li></ul></li></ul>`
        + p("Then the full run: idle, each workload alone, and six pairs (three AI workloads each with the web server, and the three AI pairs). Every experiment was repeated five times and averaged."),
      dl(["CPU: by use", "Power is not strictly proportional to use when the chip changes frequency. Tracking frequency per workload would add monitoring cost, and frequency follows the total load rather than any one workload. So the measured CPU energy, minus idle, is split by how busy each workload kept it."],
        ["GPU: reserved, plus used", "A GPU draws power for being held, even with little to compute. Charging only by use would make that part nobody's. So the idle part follows the reservation and the rest follows use."],
        ["Memory: by amount held", "Memory power is mostly static. Charging by access would undercharge a workload that holds memory without touching it. So memory is charged by the amount held, at 0.2 W per GB."],
        ["One GPU per workload", "Each workload ran on its own GPU rather than a partitioned one. That gave clean GPU readings per workload without needing partitioning support. The cost: a GPU shared between workloads was not tested."],
        ["No extra instruments in the model", "The split uses only counters and statistics a server already exposes. It is coarser than instrumenting every component, and it can be deployed as it is."]),
      dl(["The wall reading looked flat", "In several runs the wall power stayed at the idle level whatever was running. The server's clock and the logger's clock had drifted apart, so the two logs were being lined up at the wrong moments. Fixed by keeping both in time sync."],
        ["The logger went quiet", "During the AI + AI pairs the wall logger stopped responding, so those wall readings are missing. They were approximated from the neighbouring intervals."],
        ["Two sets of numbers", "The paper reports runs at a fixed CPU frequency. The raw logs, averaged over six runs, give different absolute values: the web server's whole-system power is 64 W in the paper and 77.9 W in the raw average. Each number now says which condition it comes from."]),
      p("The check: take each workload's share when two run together, and compare it with the same workload measured alone.")
        + `<table><thead><tr><th>Pair</th><th>Error of the split</th></tr></thead><tbody>
            <tr><td>AI + web server</td><td>0.1–0.4 % for the AI workload, 0.4–4.1 % for the web server</td></tr>
            <tr><td>AI + AI, unequal energy</td><td>2.4–5.2 %, average 3.7 %</td></tr>
            <tr><td>AI + AI, similar energy</td><td>1.8–2.0 %</td></tr></tbody></table>`
        + p("The largest error was about 5 %. The web server's percentage looks larger than the AI workloads' because its energy is small, not because the miss in watts is bigger.",
          "With the same allocation, energy differed by 4.7 to 11.0 times in the AI + web server pairs, and by 2.2 and 2.4 times in two of the AI pairs."),
      ul("From slices to virtual machines, which is how tenants are actually separated.", "A billing model on top of the split.", "A GPU shared between workloads, which this experiment avoided.")
        + p("None of these is done yet."),
    ],
  },
  "tesla-jr": {
    title: "Tesla Jr.: a car that drives on cameras alone",
    draft: { lead: true, from: "the project's repository", steps: [true, true, true, true, true, true, true, true] },
    meta: [["Kind", "Course project"], ["Where", "Ewha Womans University, Intelligent Robotics, spring 2026"], ["When", "May – Jun 2026"], ["Role", "One-person project"], ["Built with", "Isaac Sim 4.2, ROS 2 Humble, Nav2 (Smac Hybrid-A*, MPPI), YOLOv8, Python"],
      ["Links", '<a href="https://github.com/RainyForest23/tesla-jr">Code</a> · <a href="https://youtu.be/XRJORmt7uws">Demo video</a>']],
    outcome: "A car-like robot that reaches a goal 11 m away, around two obstacles, using only cameras and no map. It runs in a simulator; the real car is the next step and is not done.",
    part: "Everything in the project: the simulation, the car model, the three nodes, the navigation set-up and the tests. As the repository says, an AI coding assistant helped with environment set-up, debugging and documentation.",
    steps: [
      p("The decision is a build decision: can a small car be driven with cameras only, or does it need a LiDAR and a map?",
        "It is my own decision, for the next step. A real ride-on car (a Henes Broon T870) is waiting for whatever works here, and cameras are the cheap option.",
        "So the question for the simulator was narrow: does a camera-only, map-free stack get a car-shaped vehicle to a goal past obstacles?"),
      p("The usual course project looks like this:")
        + ul("a two-wheel base that can turn on the spot,", "a LiDAR,", "a map made beforehand with SLAM,", "a stock robot in Gazebo.")
        + p("Each of those makes navigation easier. A car cannot turn on the spot, a camera gives depth only where it looks, and with no map there is nothing to plan on except what has been seen so far."),
      dl(["Vehicle", "Steers with its front wheels. Wheelbase 0.65 m, wheel radius 0.12 m, footprint 1.0 × 0.6 m, tightest turn 1.0 m."],
        ["Camera", "A stereo pair facing forward, later one more on each side, together covering about 180° ahead. Each gives a depth image."],
        ["Point", "A place where the camera saw something: 307,200 of them per frame, about 27 frames a second."],
        ["Costmap cell", "A small square of floor, free or blocked. The near map rolls along with the car; nothing is stored between runs."],
        ["Goal", "A position to reach, within a tolerance of 0.35 m."],
        ["Path", "A curve from the car to the goal that a car can actually follow."],
        ["Command", "A forward speed and a turn rate, sent many times a second."],
        ["Detection", "A person found in the camera image by YOLO."])
        + map("loop", LOOP_MAP)
        + p("Actions: <b>see</b> (camera to points), <b>mark</b> (points to cells), <b>plan</b> (cells and goal to path), <b>follow</b> (path to command), <b>convert</b> (command to steering angle and wheel speed), <b>stop</b> (a person ahead)."),
      p("The smallest version was not a car. It was the simulator's stock robot driven by keyboard, with one question: do camera images and points arrive on the other side at all?")
        + `<ul class="tree"><li>Drive a car to a goal on cameras alone
            <ul><li>Get data across<ul><li>Images at about 30 a second, points at about 27</li></ul></li>
            <li>See obstacles<ul><li>Points into costmap cells</li></ul></li>
            <li>Model the car<ul><li>My own T870 model, steering and drive joints</li></ul></li>
            <li>Turn commands into wheel motion<ul><li>The conversion node, which also reports the car's position</li></ul></li>
            <li>Plan for a car<ul><li>A planner and controller that do not ask it to spin</li></ul></li>
            <li>Check it<ul><li>A straight goal, then obstacles, a gate, a corner, a maze</li></ul></li></ul></li></ul>`
        + p("Only after the stock robot worked end to end was it swapped for the car."),
      dl(["Car steering, not a two-wheel base", "Harder to plan for, and the point of the project: the real vehicle is a car."],
        ["Cameras, no LiDAR", "Cheaper, and blind wherever no camera points. Side cameras were added for that; there is still none at the back."],
        ["No map", "Nothing to prepare and nothing to go stale. The cost is that the car only knows what it has seen, which is what stopped it in the maze."],
        ["Planner: the default, then Hybrid-A*", "The default planner asked for turns a car cannot make. Hybrid-A* plans with the car's turning circle."],
        ["Controller: three tries", "The default one turns on the spot. The second followed curves but hugged walls in a corner. The third (MPPI) checks the car's real outline and may reverse."],
        ["Depth from the simulator", "The depth image is the simulator's exact one, a stand-in for real stereo matching. It kept the project about navigation. It is also the largest gap to the real car."],
        ["One node owns the car", "Driving the wheels and reporting position are done by one node, because two programs holding the same simulated car broke each other."]),
      dl(["The floor looked like a wall", "Floor points were marked as obstacles: 2,243 of 6,400 cells. A goal 2 m away came back as a 14 m path and the car stood still. The floor appeared to rise with distance and crossed the 0.15 m line. Raising it to 0.35 m fixed it."],
        ["The wheels spun in place", "The rear wheels turned at the right speed and the car barely moved. The simulator had turned each round wheel into a rough many-sided shape. Giving the wheels a sphere to roll on fixed it."],
        ["Driving stopped when position reporting started", "Two scripts each took hold of the simulated car and cancelled each other's hold. They became one node."],
        ["Data that was listed but never arrived", "The two sides of the link used different versions of the same transport and failed silently over shared memory. Forcing plain network transport fixed it."],
        ["Points that would not show", "The points and the car's position were stamped by two different clocks. Everything was moved to one clock."],
        ["It kept reversing into a wall", "The cameras look forward, left and right. Backing out of a dead end, the car could not see the wall behind it and went on reversing into it. A virtual bumper fixed that: if the car is told to move and has not moved for a second, the place 0.7 m that way is marked as an obstacle, like anything a camera saw, and the wheels stop."]),
      p("All of this is in simulation.")
        + `<table><thead><tr><th>Test</th><th>Result</th></tr></thead><tbody>
            <tr><td>Goal 11 m ahead, two obstacles</td><td>Reached. Swerved 0.13 m right, then 0.12 m left, stopped at 10.81 m (tolerance 0.35 m)</td></tr>
            <tr><td>Posts outside the front camera's view</td><td>Passed, once the side cameras were added</td></tr>
            <tr><td>A 2.4 m wide corner</td><td>Driven without touching the walls</td></tr>
            <tr><td>A person ahead</td><td>Detected at 0.82 confidence, about 18 frames a second; the car stops and goes on</td></tr>
            <tr><td>A closed maze with four corners</td><td><b>Failed</b> after the first corner</td></tr></tbody></table>`
        + p("The maze is the honest limit. The virtual bumper stopped the endless reversing and stopped the car from cheating around the outside of the maze. It did not get it through.",
          "The conclusion written down at the time: a maze like that needs a map."),
      ul("Real stereo matching in place of the simulator's depth.", "The same stack on the real car: a Jetson for the computing, motor drivers for steering and drive.", "A language model choosing the goal. The small node that accepts a goal as text is already there.")
        + p("None of these is done yet."),
    ],
  },

  "hiconsy-lecture-asr": {
    title: "Lecture subtitles, from a recording to a file a reviewer only checks",
    draft: { lead: true, from: "my commit history, my notes and the talk I give on this work", steps: [true, true, true, true, true, true, true, true] },
    meta: [["Kind", "Work"], ["Where", "Hiconsy Inc."], ["When", "Jun 2025 – Jul 2026"], ["Role", "AI R&D intern, the project's one AI developer"], ["Built with", "PyTorch, Transformers, PEFT, Optuna, stable-ts, ChromaDB, Gradio"],
      ["Left out", "The company's data, lecture text and internal screens. Counts are rounded, and quality is given as ratios rather than scores."]],
    outcome: "A line that turns a lecture recording into subtitles, a timeline and a summary, and improves from the corrections reviewers make. I took over a project that had been stopped and carried it from the training data to the tool people used.",
    part: "The AI side of the project, end to end: training data, fine-tuning, evaluation, correction, the tool that runs it all, and the loop that brings reviewers' corrections back.",
    steps: [
      p("An education company records lectures every week, and every one of them needs subtitles.",
        "The decision this supports is small and made thousands of times: <b>can this line go out as it is?</b> A reviewer makes it for each line of each lecture. The more lines that are already right, the more of the reviewer's time goes to the ones that are not.",
        "A second decision sits above it, and it is the team's: which version of the model goes into use. That one needs a number everyone trusts, which turned out to be half the work."),
      p("Two things came before, and neither has a number I can stand behind.")
        + ul("Subtitles were made outside any system I could measure, so I give no figure for the hours they took.",
          "The project itself had been tried once and stopped before I took it over in June 2025.")
        + p("What I can state is the starting point of the model. An off-the-shelf speech model handles ordinary Korean well and stumbles on a lecture's own vocabulary: subject terms, names, formulas read aloud.",
          "My own first two attempts made it worse. A model trained from scratch, and then a large adapter that also trained the embeddings, both scored below the untouched model."),
      dl(["Lecture", "One recording, from a few minutes to a couple of hours."],
        ["Clip", "A stretch of speech between two pauses, with the text that was said in it. About 100,000 of them, from about 100 hours."],
        ["Model version", "The pretrained speech model plus one trained adapter. Versions are compared with each other before one is used."],
        ["Subtitle line", "A piece of text and the time span it was said in."],
        ["Reference", "A subtitle file a reviewer has corrected. It is the yardstick, and also the next round's training material."],
        ["Term", "A dictionary entry: a form the model writes wrongly, and the form it should have written."],
        ["Output", "What people use: the subtitle file, a timeline of the lecture, a summary."],
        ["Reviewer", "The person who checks lines and corrects them."])
        + map("line", LINE_MAP)
        + p("Actions: <b>cut</b> a lecture into clips, <b>train</b> an adapter, <b>transcribe</b>, <b>score</b> a file against a reference, <b>correct</b> a line, <b>generate</b> the outputs, <b>review</b>, and <b>feed back</b> what the reviewer changed."),
      p("The smallest version was a dry run: one pass over the data with a small adapter, finished on 11 July 2025. It proved the whole path once, from cut clips to a subtitle file, before anything was tuned.")
        + treeOf(["Turn a recording into subtitles a reviewer only checks", [
          ["Make training data", [["Cut where the speech pauses"], ["Pair each clip with its own lines"]]],
          ["Adapt the model", [["Train an adapter, leave the model frozen"], ["Search the settings, 30 trials"]]],
          ["Write subtitles", [["Word-level timing into a subtitle file"], ["A batch over six GPUs that survives a bad file"]]],
          ["Know whether it is better", [["Pair lines by overlap in time"], ["Count repetition without a reference"]]],
          ["Fix what is left", [["Rules for known mistakes"], ["Look up terms that sound alike"], ["Spoken formulas into symbols"]]],
          ["Make it usable", [["One screen for the whole line"], ["Subtitles, a timeline, a summary"], ["Corrections back into the line"]]],
        ]])
        + p("Each branch was a sub-problem with its own way of failing, and most of the year went into the fourth one."),
      dl(["A pretrained model with an adapter, not a model of our own", "About 0.5% of the weights train. It needs far less data than a model built from nothing, and it keeps what the pretrained model already knows. The cost is living with that model's limits, such as hearing thirty seconds at a time."],
        ["Cut at pauses, not at fixed lengths", "A fixed window cuts sentences in half, and then the audio and its text no longer match. Cutting where the speaker pauses keeps each clip a whole utterance."],
        ["Look terms up, do not let a language model rewrite", "Asked to rewrite the lines, a language model added about 3,600 words nobody had said on one lecture. A lookup changes one term and leaves the rest of the line alone."],
        ["Sound first, meaning second", "The mistakes are mishearings. So a candidate term is scored mostly by how alike it sounds, letter by letter inside each syllable, and only partly by whether it fits the sentence."],
        ["Cheapest step first", "Rules, then lookup, then a language model only for what is left. Most lines never reach the expensive step, and fewer correct lines get changed."],
        ["A language model for formulas only, on our own server", "A formula read aloud is a matter of form, which a language model handles well. An open 32-billion-parameter model does it from context, squeezed to 4 bits so it fits on one GPU. If its answer is more than three times as long as the line, the line is kept as it was."],
        ["Pair lines by time when scoring", "It makes versions that cut the lecture differently comparable. The cost: about a fifth of the reviewer's lines find no partner."]),
      dl(["It would not stop", "The first fine-tuned models repeated a syllable until the output ran out of room. Decoding penalties hid it. Printing the token IDs showed that padding, end-of-text and start were all the same number, so a rule about padding was also a rule about stopping. I gave padding its own ID, resized the embeddings and trained again. How much each change mattered I could not later measure."],
        ["Six GPUs read the same data", "The data came as a stream with no known length, so nothing dealt it out. The only sign was a counter: 233 steps in, the epoch read 0.08 where 0.27 was due. Loading the data as a list fixed it."],
        ["The error tripled between two checkpoints", "Nothing was wrong with the model. The evaluation let it write far longer than any real line, which gave repetition room to grow. Shortening that limit brought the number back."],
        ["The adapter would not merge", "Adding the padding token had made the vocabulary one entry longer than the model's embedding table. The sizes had to be matched before the two could be joined."],
        ["A fine-tuned language model got worse", "I fine-tuned the language model on about 190,000 correction pairs to do the correction itself. On a small test it fixed fewer terms than the same model untouched. The training answers ran on into the next sentence, so it had learned to keep writing. Adding examples to leave alone, about a third of the data, cut its false fixes by more than half, and I stopped using it for correction."],
        ["Disks, caches, batches", "Much of the first month went to things no paper mentions: full disks, caches in the wrong place, clips too long to batch."]),
      p("How we know is the result I would point to first. Versions cut a lecture into lines differently, so comparing by line number scores the cutting and not the hearing. Each line is paired with the reviewer's line it overlaps most in time, and words are compared after that.")
        + table(["What was compared", "Result"], [
          ["A language model rewriting the lines, against looking terms up", "About 3,600 inserted words against fewer than 200, on the same lecture"],
          ["Lookup correction, against the adapter alone", "About 200 fewer word errors on that lecture"],
          ["Repetition", "Measured without a reference: the share of lines where repeated four-word runs make up more than half"],
          ["Formula conversion", "12 tests, including the case where the answer is thrown away for being too long"],
        ])
        + p("The limits are real. The comparison rests on one lecture of 107 minutes in one subject. About a fifth of the reviewer's lines are left unpaired. And the reference was made by reviewers correcting an earlier model's output, which leans it toward that model's way of cutting lines.",
          "Scores themselves are left out of this page."),
      ul("A gate for new versions: one goes into use only if the overall error grows by no more than 5% and no subject's by more than 10%.", "Training on new lectures as they arrive, without redoing the whole set.", "A newer speech model, compared by a rule written down before the test was run.")
        + p("The first two were designed in December 2025 and the comparison was built in June 2026. None was finished when my internship ended."),
    ],
  },
};
