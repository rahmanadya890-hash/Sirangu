import type { CollectionConfig } from 'payload'

import { createFolderField, createTagField } from 'payload'
import { refreshMenu } from './Sirangu'

export const Media: CollectionConfig = {
  slug: 'media',
  hooks: { afterChange: [refreshMenu], afterDelete: [refreshMenu] },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
    },
    createFolderField({ relationTo: 'folders' }),
    createTagField({ relationTo: 'tags' }),
  ],
  upload: true,
}
