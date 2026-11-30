export type PageCopy = { eyebrow: string; title: string; intro: string; body: string; imageUrl?: string; videoUrl?: string }

export const pageDefaults: Record<string, PageCopy> = {
  home: { eyebrow: 'USA-Nepal Community Outreach Network', title: 'Building Futures, Strengthening Societies', intro: 'We love America and we enjoy serving underprivileged people!', body: 'UNCON’s mission is to work with communities to help alleviate hunger & poverty and support health care activities to the underprivileged people in Nepal and other parts of the world.' },
  about: { eyebrow: 'About us', title: 'Working with communities to fight hunger and poverty.', intro: 'The USA-Nepal Community Outreach Network (UNCON) is a volunteer-driven organization serving underprivileged people in Nepal and other parts of the world.', body: 'UNCON’s mission is to work with communities to help alleviate hunger & poverty and support health care activities to the underprivileged people in Nepal and other parts of the world.' },
  communities: { eyebrow: 'Communities', title: 'Together, place by place.', intro: 'Our work is strongest when it is shaped by the people who live it.', body: 'UNCON works through community groups, partner organizations and volunteers. Explore the communities and programs that are part of our network.' },
  gallery: { eyebrow: 'Gallery', title: 'Moments from our work.', intro: 'Photographs from our projects, events and community programs.', body: '' },
  team: { eyebrow: 'Our team', title: 'The people behind UNCON.', intro: 'Volunteers, board members and partners who make our work possible.', body: '' },
  contact: { eyebrow: 'Contact us', title: 'Let’s start a conversation.', intro: 'Questions, ideas, or a wish to volunteer or become a member? We’d like to hear from you.', body: 'Send us a note using the form and a member of the UNCON team will follow up using the email address you provide.' },
}
