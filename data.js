// Topics, tiers, original warm-ups, and a backup list of IMO problems.
window.TOPICS = ["Algebra", "Combinatorics", "Geometry", "Number Theory"];

window.TIERS = [
  { id: "warmup",     name: "Warm-up",    rank: "E", xp: 5 },
  { id: "trainee",    name: "Trainee",    rank: "D", xp: 10 },
  { id: "challenger", name: "Challenger", rank: "C", xp: 20, configs: ["JBMO"] },
  { id: "elite",      name: "Elite",      rank: "A", xp: 35, configs: ["European_Girls'_Mathematical_Olympiad_EGMO", "Asia_Pacific_Mathematics_Olympiad_APMO", "Balkan_Mathematical_Olympiad", "Romanian_Master_of_Mathematics_RMM"] },
  { id: "boss",       name: "IMO boss",   rank: "S", xp: 60, configs: ["IMO"] }
];

// [id, topic, tier, statement, hint]
window.LOCAL_PROBLEMS = [
  ["a1","Algebra","warmup","If $x+\\frac1x=5$, find $x^2+\\frac1{x^2}$.","Square both sides."],
  ["a2","Algebra","warmup","Find all real $x$ with $|x-1|+|x-5|=4$.","Think of distances on a number line."],
  ["a3","Algebra","warmup","Compute $\\sum_{k=1}^{99}\\frac{1}{k(k+1)}$.","Split each term into a difference."],
  ["a4","Algebra","trainee","Prove that $a^2+b^2+c^2\\ge ab+bc+ca$ for all real $a,b,c$, and find when equality holds.","Double both sides and look for squares."],
  ["a5","Algebra","trainee","Find all $f:\\mathbb R\\to\\mathbb R$ with $f(x+y)+f(x-y)=2x^2+2y^2$ for all real $x,y$.","Put $y=0$."],
  ["c1","Combinatorics","warmup","How many diagonals does a convex 12-gon have?","Count pairs of vertices, then remove the sides."],
  ["c2","Combinatorics","warmup","How many people must be in a room to guarantee that two share a birth month?","Pigeonhole."],
  ["c3","Combinatorics","warmup","How many paths go from $(0,0)$ to $(4,3)$ using unit steps right or up?","Choose which steps go up."],
  ["c4","Combinatorics","trainee","Two opposite corners are removed from an $8\\times 8$ board. Prove that 31 dominoes cannot cover the rest.","Colour the board."],
  ["c5","Combinatorics","trainee","Prove that any $n+1$ numbers chosen from $\\{1,2,\\dots,2n\\}$ include two that are coprime.","Which pairs are always coprime?"],
  ["g1","Geometry","warmup","A right triangle has legs 6 and 8. Find its inradius.","Area equals inradius times semiperimeter."],
  ["g2","Geometry","warmup","In a cyclic quadrilateral $ABCD$, $\\angle A=73^\\circ$. Find $\\angle C$.","Opposite angles."],
  ["g3","Geometry","warmup","Find the area of a triangle with sides 13, 14, 15.","Heron, or drop the altitude to side 14."],
  ["g4","Geometry","trainee","Prove that the midpoints of the sides of any quadrilateral form a parallelogram.","Draw a diagonal."],
  ["g5","Geometry","trainee","Point $P$ is inside an equilateral triangle. Prove that the sum of its distances to the three sides does not depend on $P$.","Split the area into three triangles."],
  ["n1","Number Theory","warmup","Find the last digit of $7^{2027}$.","Powers of 7 repeat their last digit."],
  ["n2","Number Theory","warmup","How many positive divisors does $360$ have?","Factorise first."],
  ["n3","Number Theory","warmup","Find $\\gcd(2184,\\,1001)$.","Euclid's algorithm."],
  ["n4","Number Theory","trainee","Prove that $n^3-n$ is divisible by 6 for every integer $n$.","Factorise."],
  ["n5","Number Theory","trainee","Find all primes $p$ such that $p^2+2$ is also prime.","Look modulo 3."]
].map(([id,topic,tier,text,hint]) => ({ key: "local:" + id, title: "Drill " + id.toUpperCase(), topic, tier, text, hint }));

// Backup IMO references (statements are read on AoPS).
window.IMO_LIST = {
  "Algebra": ["2001-2","2005-3","2008-2","2008-4","2010-1","2012-2","2012-4","2014-1","2019-1","2020-2","2024-1"],
  "Combinatorics": ["2011-4","2014-2","2015-1","2019-5","2021-1","2022-1","2024-3","2024-5","2025-1"],
  "Geometry": ["2006-1","2008-1","2009-2","2009-4","2012-1","2016-1","2018-1","2020-1","2022-4","2023-2","2025-2"],
  "Number Theory": ["1959-1","1964-1","1988-6","2005-4","2009-1","2013-1","2015-2","2017-1","2019-4","2023-1"]
};
