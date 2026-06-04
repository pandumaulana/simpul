// Import TinyMCE core from npm — eliminates all separate plugin HTTP requests
import 'tinymce/tinymce'
import 'tinymce/themes/silver'
import 'tinymce/icons/default'
import 'tinymce/models/dom'
import 'tinymce/plugins/lists'
import 'tinymce/plugins/link'
import 'tinymce/plugins/image'
import 'tinymce/plugins/table'
import 'tinymce/plugins/code'
import 'tinymce/plugins/wordcount'
import 'tinymce/skins/ui/oxide/skin.min.css'

import { Editor } from '@tinymce/tinymce-react'

interface Props {
  value: string
  onChange: (content: string) => void
  height?: number
}

export function TinyMCEEditor({ value, onChange, height = 500 }: Props) {
  return (
    <Editor
      value={value}
      onEditorChange={onChange}
      init={{
        height,
        menubar: false,
        skin: false,
        content_css: false,
        plugins: 'lists link image table code wordcount',
        toolbar:
          'undo redo | blocks | bold italic underline | ' +
          'bullist numlist blockquote | link image table | code',
        block_formats: 'Paragraph=p; Heading 2=h2; Heading 3=h3; Heading 4=h4',
        image_advtab: true,
        automatic_uploads: false,
        promotion: false,
        branding: false,
        resize: true,
        license_key: 'gpl',
      }}
    />
  )
}
