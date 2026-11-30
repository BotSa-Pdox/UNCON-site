// Field layouts for the simple list managers in the admin panel.
export type Field = { key: string; label: string; type: 'text' | 'textarea' | 'image' | 'number'; required?: boolean; placeholder?: string; hint?: string }
export type RecordsConfig = {
  resource: 'gallery' | 'team' | 'communities'; title: string; intro: string; addLabel: string; titleKey: string; subtitleKey?: string; imageKey?: string
  fields: Field[]; blank: Record<string, unknown>; slugFrom?: string
}

export const galleryConfig: RecordsConfig = {
  resource: 'gallery', title: 'Gallery', intro: 'Photos shown on the Gallery page.', addLabel: 'Add photo', titleKey: 'title', subtitleKey: 'category', imageKey: 'imageUrl',
  blank: { title: '', category: 'Events', imageUrl: '', altText: '', location: '', published: false },
  fields: [{ key: 'imageUrl', label: 'Photo', type: 'image' }, { key: 'title', label: 'Title', type: 'text', required: true }, { key: 'category', label: 'Category', type: 'text', required: true, placeholder: 'Events, Projects, Community…' }, { key: 'altText', label: 'Describe the photo', type: 'text', required: true, hint: 'Helps people using screen readers.' }, { key: 'location', label: 'Location', type: 'text' }],
}
export const teamConfig: RecordsConfig = {
  resource: 'team', title: 'Team', intro: 'People shown on the Our Team page.', addLabel: 'Add team member', titleKey: 'name', subtitleKey: 'role', imageKey: 'imageUrl',
  blank: { name: '', role: '', bio: '', imageUrl: '', sortOrder: 0, published: false },
  fields: [{ key: 'imageUrl', label: 'Photo', type: 'image' }, { key: 'name', label: 'Name', type: 'text', required: true }, { key: 'role', label: 'Role', type: 'text', required: true }, { key: 'bio', label: 'Short bio', type: 'textarea' }, { key: 'sortOrder', label: 'Order on page', type: 'number', hint: 'Smaller numbers appear first.' }],
}
export const communitiesConfig: RecordsConfig = {
  resource: 'communities', title: 'Communities', intro: 'Communities and programs shown on the Communities page.', addLabel: 'Add community', titleKey: 'name', subtitleKey: 'location', imageKey: 'imageUrl', slugFrom: 'name',
  blank: { name: '', slug: '', location: '', summary: '', imageUrl: '', projectSlugs: [], published: false },
  fields: [{ key: 'imageUrl', label: 'Photo', type: 'image' }, { key: 'name', label: 'Name', type: 'text', required: true }, { key: 'location', label: 'Location', type: 'text', required: true }, { key: 'summary', label: 'About this community', type: 'textarea', required: true }],
}
