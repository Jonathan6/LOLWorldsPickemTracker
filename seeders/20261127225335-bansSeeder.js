'use strict';
const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');
const filePath = ('data/miniSeed.csv');

/*
    load in champions
    load in games
    parse through data finding team rows
    identify which game it is

    table schema: bans_id, games_id, champions_id, order
      created so no need to worry, need to find the game id, need to load in champions table data, order found in data
    data format: ban1, ban2, ban3, ban4, ban5
      found under participantid 100/200
    */

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
      //load in champions
      const champions = await queryInterface.sequelize.query(
        'SELECT * FROM champions',
        { type: Sequelize.QueryTypes.SELECT }
      );

      const games = await queryInterface.sequelize.query(
        'SELECT * FROM games',
        { type: Sequelize.QueryTypes.SELECT }
      );

      //iterate through the data
      const banData = await new Promise((resolve, reject) => {
        const results = [];
        const stack = [];

        fs.createReadStream(path.join(__dirname, filePath))
          .pipe(csv())
          .on('data', (row) => {
            //finding the rows for all the team data
            if (row.participantid.trim() === "100") {
              stack.push(row);
              return
            }
            
            //found both teams
            if (row.participantid.trim() === "200") {
              stack.push(row);

              // find game_id
              const dateObj = new Date(stack[0].date);
              const gameId = games.find(({date}) => date.getTime() === (dateObj).getTime());
              
              var team1;
              var team2;

              //if team is first ban set team1 and team2
              //else set team2 and team1
              if (stack[0].firstPick) {
                team1 = stack[0];
                team2 = stack[1];
              } else {
                team2 = stack[0];
                team1 = stack[1];
              }

              var banOrder = [];
              banOrder.push(team1.ban1);
              banOrder.push(team2.ban1);
              banOrder.push(team1.ban2);
              banOrder.push(team2.ban2);
              banOrder.push(team1.ban3);
              banOrder.push(team2.ban3);
              banOrder.push(team2.ban4);
              banOrder.push(team1.ban4);
              banOrder.push(team2.ban5);
              banOrder.push(team1.ban5);

              var count = 1;
              banOrder.forEach((champion_name) => {
                //find champion id
                const championId = champions.find(({name}) => name === champion_name).champions_id;
                //add to results
                results.push({
                  games_id: gameId,
                  champions_id: championId,
                  order: count
                });
                
                count += 1;
              });

              stack.pop();
              stack.pop();
            }
          })
          .on('end', () => resolve(results))
          .on('error', reject);
        });

      await queryInterface.bulkInsert('Bans', banData, {});
    },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Bans', null, {});
  }
};
