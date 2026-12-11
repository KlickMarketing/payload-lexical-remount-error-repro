import type { CollectionConfig } from 'payload'

export const Posts: CollectionConfig = {
  slug: 'posts',
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Content',
          fields: [
            { name: 'title', type: 'text', required: true },
            { name: 'body', type: 'richText', required: true },
          ],
        },
        { label: 'Other', fields: [{ name: 'note', type: 'text' }] },
      ],
    },
  ],
}
