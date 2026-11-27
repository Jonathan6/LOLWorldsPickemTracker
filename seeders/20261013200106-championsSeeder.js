'use strict';
const fs = require('fs');
const path = require('path');
const csv = require('csv-parser');
const filePath = 'data/champions.csv';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
  const ChampionData = await new Promise((resolve, reject) => {
    const results = [];
    fs.createReadStream(path.join(__dirname, filePath))
      .pipe(csv())
      .on('data', (row) => {
        results.push({
          name: row.Name.trim(),
          title: row.Title.trim(),
          class: row.Class.trim(),
          release_date: row.Date.trim()
        });
      })
      .on('end', () => resolve(results))
      .on('error', reject);
    });
    await queryInterface.bulkInsert('Champions', ChampionData, {});
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Champions', null, {});
  }
};
