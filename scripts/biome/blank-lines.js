import { ast, defineRule, nodeKinds, registerDiagnostic } from '@biomejs/runtime/plugin'

const separated = nodeKinds(
  'JS_BLOCK_STATEMENT',
  'JS_IF_STATEMENT',
  'JS_FOR_STATEMENT',
  'JS_FOR_IN_STATEMENT',
  'JS_FOR_OF_STATEMENT',
  'JS_WHILE_STATEMENT',
  'JS_DO_WHILE_STATEMENT',
  'JS_SWITCH_STATEMENT',
  'JS_TRY_STATEMENT',
  'JS_TRY_FINALLY_STATEMENT',
  'JS_FUNCTION_DECLARATION',
  'JS_CLASS_DECLARATION',
  'JS_EXPORT',
  'JS_RETURN_STATEMENT',
  'JS_THROW_STATEMENT',
  'TS_INTERFACE_DECLARATION',
  'TS_TYPE_ALIAS_DECLARATION',
)

const functions = nodeKinds(
  'JS_ARROW_FUNCTION_EXPRESSION',
  'JS_FUNCTION_EXPRESSION',
  'JS_CLASS_EXPRESSION',
)

function needsSeparation(node) {
  return separated.has(node) || node.descendants(functions).length > 0
}

const imports = nodeKinds('JS_IMPORT')
const classMembers = nodeKinds('JS_CLASS_MEMBER_LIST')

export const blankLines = defineRule({
  query: ast('JS_MODULE_ITEM_LIST', 'JS_STATEMENT_LIST', 'JS_CLASS_MEMBER_LIST'),
  run(list) {
    const statements = list.childrenWithTokens()

    for (let index = 1; index < statements.length; index++) {
      const previous = statements[index - 1]
      const current = statements[index]
      const needsBlankLine =
        classMembers.has(list) ||
        needsSeparation(previous) ||
        needsSeparation(current) ||
        (imports.has(previous) && !imports.has(current))

      if (!needsBlankLine) {
        continue
      }

      const trivia = current.leadingTrivia()

      const firstComment = trivia.findIndex((piece) => piece.isComment())

      const gap = firstComment < 0 ? trivia : trivia.slice(0, firstComment)

      if (gap.filter((piece) => piece.kind === 'newline').length < 2) {
        registerDiagnostic(
          firstComment < 0 ? current : trivia[firstComment],
          'error',
          'Separe os blocos com uma linha em branco.',
        )
      }
    }
  },
})
