import Mustache from 'mustache';

export class TemplateRenderer {
  constructor() {
    // Add helper functions for Mustache templates
    this.setupHelpers();
  }

  render(template: string, data: any): string {
    return Mustache.render(template, {
      ...data,
      ...this.getHelpers(),
    });
  }

  renderFile(templatePath: string, data: any): Promise<string> {
    // This would load template from file system in a real implementation
    // For now, we'll use the inline templates in ProjectGenerator
    throw new Error('File-based templates not implemented yet');
  }

  private setupHelpers(): void {
    // Mustache doesn't support functions in templates by default
    // We'll add helper data properties instead
  }

  private getHelpers(): any {
    return {
      convertMongooseType: () => (text: string, render: (template: string) => string) => {
        const type = render(text);
        const typeMap: Record<string, string> = {
          string: 'String',
          number: 'Number',
          boolean: 'Boolean',
          date: 'Date',
          objectid: 'mongoose.Schema.Types.ObjectId',
          array: 'Array',
        };
        return typeMap[type.toLowerCase()] || 'String';
      },
      
      convertPrismaType: () => (text: string, render: (template: string) => string) => {
        const type = render(text);
        const typeMap: Record<string, string> = {
          string: 'String',
          number: 'Int',
          boolean: 'Boolean',
          date: 'DateTime',
          objectid: 'String',
          array: 'String[]',
        };
        return typeMap[type.toLowerCase()] || 'String';
      },
      
      convertSequelizeType: () => (text: string, render: (template: string) => string) => {
        const type = render(text);
        const typeMap: Record<string, string> = {
          string: 'string',
          number: 'number',
          boolean: 'boolean',
          date: 'Date',
          objectid: 'string',
          array: 'string[]',
        };
        return typeMap[type.toLowerCase()] || 'string';
      },
      
      convertSequelizeDataType: () => (text: string, render: (template: string) => string) => {
        const type = render(text);
        const typeMap: Record<string, string> = {
          string: 'STRING',
          number: 'INTEGER',
          boolean: 'BOOLEAN',
          date: 'DATE',
          objectid: 'STRING',
          array: 'JSON',
        };
        return typeMap[type.toLowerCase()] || 'STRING';
      },
      
      isTypeScript: (language: string) => language === 'typescript',
    };
  }
}
