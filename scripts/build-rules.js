import fs from 'fs';
import path from 'path';

const projectRoot = process.cwd();
const envPath = path.join(projectRoot, '.env');
const templatePath = path.join(projectRoot, 'firestore.template.rules');
const outputPath = path.join(projectRoot, 'firestore.rules');

let headEmails = ['phongtt35@fpt.edu.vn', 'admin@fpt.edu.vn']; // default fallback

if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  const lines = envContent.split('\n');
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith('VITE_HEAD_EMAILS=')) {
      const valuePart = trimmed.substring('VITE_HEAD_EMAILS='.length).trim();
      // Remove surrounding quotes if they exist
      const cleanValue = valuePart.replace(/^["']|["']$/g, '');
      if (cleanValue) {
        headEmails = cleanValue.split(',').map(email => email.trim().toLowerCase());
      }
      break;
    }
  }
}

// Convert emails array to rules-compatible array literal: ['email1', 'email2']
const rulesArrayStr = '[' + headEmails.map(email => `'${email}'`).join(', ') + ']';

if (fs.existsSync(templatePath)) {
  let templateContent = fs.readFileSync(templatePath, 'utf8');
  const finalContent = templateContent.replace(/__HEAD_EMAILS__/g, rulesArrayStr);
  fs.writeFileSync(outputPath, finalContent, 'utf8');
  console.log(`Successfully compiled firestore.rules with HOD emails: ${headEmails.join(', ')}`);
} else {
  console.error('Error: firestore.template.rules not found!');
  process.exit(1);
}
