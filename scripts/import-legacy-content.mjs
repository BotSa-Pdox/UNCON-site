// Optional: imports a handful of posts copied from the previous site (usanepalnetwork.org) so the blog is not empty.
// Safe to run more than once (existing slugs are skipped). Images are linked from the old site; re-upload them in
// Admin > Media library and edit the post if you want to stop depending on the old website.
import { readFileSync, existsSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import pg from 'pg'

for (const f of ['.env.local', '.env']) {
  if (!existsSync(f)) continue
  for (const line of readFileSync(f, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '')
  }
}
const img = (id) => `https://static.wixstatic.com/media/${id}`
const p = (t) => `<p>${t}</p>`

const posts = [
  { slug: 'project-completion-solid-waste-management-initiative-at-dhaularagiri-multiple-campus', title: 'Project Completion: Solid Waste Management Initiative at Dhaularagiri Multiple Campus', date: '2025-09-02', category: 'Latest', author: 'UNCON', image: img('471f5a_6988bc6ddee04dc783e60c6c4498ed47~mv2.jpg'),
    content: `<img src="${img('471f5a_8f985fcca08049a9a6abd49d60199610~mv2.jpg')}" alt="Dhaularagiri Multiple Campus waste management project" />` +
      p('We are pleased to announce the successful completion of a solid waste management project jointly initiated by UNCON and Dhaularagiri Multiple Campus (DMC). This marks one of UNCON’s most ambitious and impactful environmental initiatives to date—and our first collaborative project with a leading academic institution.') +
      p('The project aimed to assist the campus in effectively managing the solid waste generated on its premises. By applying the principles of Reduce, Reuse, and Recycle (3R), the initiative has not only improved the cleanliness of the campus surroundings but also demonstrated how waste can be transformed into a valuable resource—organic fertilizer—while supporting broader municipal waste management and environmental conservation efforts.') +
      `<img src="${img('471f5a_14f30b702b6047b68d03d2ba9ca7be40~mv2.jpg')}" alt="Waste management facility at the campus" />` +
      p('This model project stands as a replicable example for institutions and communities across Nepal. Locals are now encouraged to visit the campus to observe how sustainable waste management can be implemented within their own sectors—both public and private. As a result, the campus environment is visibly cleaner, and the surrounding community is gradually recognizing the long-term benefits.') +
      p('Building on this success, DMC plans to extend similar initiatives to nearby high schools, other campuses, and communities—furthering environmental awareness and inspiring action for sustainable waste practices.') +
      p('This project would not have been possible without the leadership of Dr. Sudarshan Silwal, who assembled a dedicated team of professors, students, and staff. Their tireless efforts were instrumental in the successful execution of the project. Thank you to the entire DMC team for your commitment to this noble endeavor.') +
      p('UNCON is proud to have partnered in this meaningful project and remains committed to fostering environmental resilience through community-based solutions.') +
      '<h3>Project Background</h3>' + p('Solid waste management remains a pressing challenge in Nepal, driven by rapid urbanization and the absence of coherent policies. Dhaularagiri Multiple Campus, a respected academic institution, sought to address this issue through the 3R methodology. The project aimed to raise awareness among students, faculty, staff, and the local community about the harmful impacts of poor waste disposal on both ecosystems and public health.') +
      p('The ultimate goal was to establish a replicable waste management model that could be adopted by local communities, including Baglung Municipality.') +
      '<h3>Project Details</h3><p><strong>Duration:</strong> 9 months</p><p><strong>Primary beneficiaries:</strong></p><ul><li>Campus students and staff</li><li>Local community</li><li>Baglung Municipality and surrounding areas</li></ul>' },
  { slug: 'pvsa-recipients-appreciation-and-award-distribution', title: 'PVSA Recipients Appreciation and Award Distribution', date: '2024-04-21', category: 'Stories', author: 'UNCON', image: img('471f5a_4c661c71d2674bd88873b509b2c1710d~mv2.jpeg'),
    content: p('We would like to share our happiness that the UNCON Women For Women team was able to donate the funds we received from our community to Sharing Life Community Outreach &amp; Mesquite TX Tri East - NAACP yesterday at the Mesquite Mayor’s office.') + p('With this donation, Sharing Life Community will be able to provide meals to 1500 families in need during this holiday season!') + p('Donation to NAACP will help their mental health initiative for MISD students to pursue their career in this profession.') },
  { slug: 'uncon-10-year-celebration', title: 'UNCON 10 Year Celebration', date: '2025-01-04', category: 'Events', author: 'UNCON', image: img('471f5a_411b3fe66c2340f38842479174b1d16e~mv2.jpg'),
    content: p('UNCON has proudly celebrated its 10th anniversary. This milestone not only signifies a decade of achievements but also heralds the start of many more years filled with collaboration, growth, and innovation.') },
  { slug: 'distribution-of-warm-clothes', title: 'Distribution of warm clothes', date: '2024-12-16', category: 'Events', author: 'UNCON', image: img('471f5a_c0dace9fa3474931a3d5cf866e056e9a~mv2.jpg'),
    content: p('Distributed warm clothes like sweaters, tracksuits, and trousers to three schools in Golanjar in association with Sanskar School.') },
  { slug: 'youth-empowerment', title: 'Youth Empowerment', date: '2024-11-30', category: 'Events', author: 'UNCON', image: img('471f5a_ac5793de51f44bdd910f9bed4539926a~mv2.jpg'),
    content: p('The Youth Club of Naurange Tole in Bharatpur 12, under the guidance of the Naurange Community Organization, organized a successful quiz competition.') },
]
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim()
const client = new pg.Client({ connectionString: process.env.DATABASE_URL?.replace(/sslmode=(require|prefer|verify-ca)/, 'sslmode=verify-full') })
await client.connect()
let added = 0
for (const post of posts) {
  const excerpt = text(post.content).slice(0, 180).replace(/\s+\S*$/, '') + '…'
  const result = await client.query(
    `INSERT INTO posts (id, slug, title, excerpt, content, featured_image, author, category, tags, status, published_at, user_id)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'[]','published',$9,'legacy-import') ON CONFLICT (slug) DO NOTHING`,
    [randomUUID(), post.slug, post.title, excerpt, post.content, post.image, post.author, post.category, new Date(post.date + 'T12:00:00Z')])
  added += result.rowCount
}
await client.end()
console.log(`Imported ${added} post(s) (${posts.length - added} already existed).`)
