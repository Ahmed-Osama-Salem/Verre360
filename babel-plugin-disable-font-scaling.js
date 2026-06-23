/**
 * Injects allowFontScaling={false} on every <Text> and <TextInput> JSX element
 * so iOS Dynamic Type (Settings → Larger Text) cannot override layout.
 */
module.exports = function disableFontScalingPlugin() {
  return {
    name: 'disable-font-scaling',
    visitor: {
      JSXOpeningElement(path) {
        const name = path.node.name;
        let elementName = null;

        if (name.type === 'JSXIdentifier') {
          elementName = name.name;
        } else if (
          name.type === 'JSXMemberExpression' &&
          name.property.type === 'JSXIdentifier'
        ) {
          elementName = name.property.name;
        }

        if (elementName !== 'Text' && elementName !== 'TextInput') {
          return;
        }

        const hasAllowFontScaling = path.node.attributes.some(
          attr =>
            attr.type === 'JSXAttribute' &&
            attr.name.type === 'JSXIdentifier' &&
            attr.name.name === 'allowFontScaling',
        );
        if (hasAllowFontScaling) {
          return;
        }

        const t = require('@babel/types');
        path.node.attributes.push(
          t.jsxAttribute(
            t.jsxIdentifier('allowFontScaling'),
            t.jsxExpressionContainer(t.booleanLiteral(false)),
          ),
          t.jsxAttribute(
            t.jsxIdentifier('maxFontSizeMultiplier'),
            t.jsxExpressionContainer(t.numericLiteral(1)),
          ),
        );
      },
    },
  };
};
