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

    table schema: picks_id, games_id, champions_id, order
      created so no need to worry, need to find the game id, need to load in champions table data, order found in data
    data format: pick1, pick2, pick3, pick4, pick5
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
      const pickData = await new Promise((resolve, reject) => {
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

              //find game it's from
              const gameId = games.find(({date}) => date.getTime() === (new Date(stack[0].date)).getTime()).games_id;

              var team1;
              var team2;

              //if team is first pick set team1 and team2
              //else set team2 and team1
              if (stack[0].firstPick) {
                team1 = stack[0];
                team2 = stack[1];
              } else {
                team2 = stack[0];
                team1 = stack[1];
              }

              var pickOrder = [];
              pickOrder.push(team1.pick1);
              pickOrder.push(team2.pick1);
              pickOrder.push(team2.pick2);
              pickOrder.push(team1.pick2);
              pickOrder.push(team1.pick3);
              pickOrder.push(team2.pick3);
              pickOrder.push(team2.pick4);
              pickOrder.push(team1.pick4);
              pickOrder.push(team1.pick5);
              pickOrder.push(team2.pick5);

              var count = 1;
              console.log(champions);
              pickOrder.forEach((champion_name) => {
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
      await queryInterface.bulkInsert('Picks', pickData, {});
    },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Picks', null, {});
  }
};
