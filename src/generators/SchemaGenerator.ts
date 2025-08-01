import path from 'path';
import { SchemaTemplate } from '../types';
import { writeFile, pathExists, toPascalCase, ensureDir } from '../utils';
import { TemplateRenderer } from './TemplateRenderer';

export class SchemaGenerator {
  private config: SchemaTemplate;
  private templateRenderer: TemplateRenderer;

  constructor(config: SchemaTemplate) {
    this.config = config;
    this.templateRenderer = new TemplateRenderer();
  }

  async generate(targetPath: string): Promise<void> {
    // Determine if project uses TypeScript
    const tsConfigExists = await pathExists(path.join(targetPath, 'tsconfig.json'));
    const extension = tsConfigExists ? 'ts' : 'js';
    
    const modelsDir = path.join(targetPath, 'src', 'models');
    await ensureDir(modelsDir);
    
    const filePath = path.join(modelsDir, `${this.config.name}.${extension}`);
    
    let template: string;
    switch (this.config.type) {
      case 'mongoose':
        template = tsConfigExists ? this.getMongooseTypeScriptTemplate() : this.getMongooseJavaScriptTemplate();
        break;
      case 'prisma':
        template = this.getPrismaTemplate();
        break;
      case 'sequelize':
        template = tsConfigExists ? this.getSequelizeTypeScriptTemplate() : this.getSequelizeJavaScriptTemplate();
        break;
      default:
        throw new Error(`Unknown schema type: ${this.config.type}`);
    }
    
    const content = this.templateRenderer.render(template, {
      name: this.config.name,
      className: toPascalCase(this.config.name),
      fields: this.config.fields,
    });
    
    await writeFile(filePath, content);
  }

  private getMongooseTypeScriptTemplate(): string {
    return `import mongoose, { Document, Schema } from 'mongoose';

export interface I{{className}} extends Document {
{{#fields}}
  {{name}}: {{#convertMongooseType}}{{type}}{{/convertMongooseType}};
{{/fields}}
}

const {{className}}Schema: Schema = new Schema({
{{#fields}}
  {{name}}: {
    type: {{#convertMongooseType}}{{type}}{{/convertMongooseType}},
    required: {{required}},
  },
{{/fields}}
}, {
  timestamps: true,
});

export const {{className}} = mongoose.model<I{{className}}>('{{className}}', {{className}}Schema);
`;
  }

  private getMongooseJavaScriptTemplate(): string {
    return `const mongoose = require('mongoose');

const {{className}}Schema = new mongoose.Schema({
{{#fields}}
  {{name}}: {
    type: {{#convertMongooseType}}{{type}}{{/convertMongooseType}},
    required: {{required}},
  },
{{/fields}}
}, {
  timestamps: true,
});

module.exports = mongoose.model('{{className}}', {{className}}Schema);
`;
  }

  private getPrismaTemplate(): string {
    return `// Add this to your Prisma schema file (schema.prisma)

model {{className}} {
{{#fields}}
  {{name}} {{#convertPrismaType}}{{type}}{{/convertPrismaType}}{{#required}}{{/required}}{{^required}}?{{/required}}
{{/fields}}
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
`;
  }

  private getSequelizeTypeScriptTemplate(): string {
    return `import { DataTypes, Model, Optional } from 'sequelize';
import { sequelize } from '../config/database';

interface {{className}}Attributes {
{{#fields}}
  {{name}}: {{#convertSequelizeType}}{{type}}{{/convertSequelizeType}};
{{/fields}}
}

interface {{className}}CreationAttributes extends Optional<{{className}}Attributes, 'id'> {}

class {{className}} extends Model<{{className}}Attributes, {{className}}CreationAttributes> 
  implements {{className}}Attributes {
{{#fields}}
  public {{name}}!: {{#convertSequelizeType}}{{type}}{{/convertSequelizeType}};
{{/fields}}

  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

{{className}}.init(
  {
{{#fields}}
    {{name}}: {
      type: DataTypes.{{#convertSequelizeDataType}}{{type}}{{/convertSequelizeDataType}},
      allowNull: {{^required}}true{{/required}}{{#required}}false{{/required}},
    },
{{/fields}}
  },
  {
    sequelize,
    modelName: '{{className}}',
  }
);

export { {{className}} };
`;
  }

  private getSequelizeJavaScriptTemplate(): string {
    return `const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/database');

const {{className}} = sequelize.define('{{className}}', {
{{#fields}}
  {{name}}: {
    type: DataTypes.{{#convertSequelizeDataType}}{{type}}{{/convertSequelizeDataType}},
    allowNull: {{^required}}true{{/required}}{{#required}}false{{/required}},
  },
{{/fields}}
});

module.exports = {{className}};
`;
  }
}
