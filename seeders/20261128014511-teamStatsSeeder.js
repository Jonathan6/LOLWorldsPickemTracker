'use strict';
const fs = require('fs');
const csv = require('csv-parser');
const path = require('path');
const filePath = ('data/miniSeed.csv');

/*
  Overview
  
  data value    schema name

                game_id
  firstPick   = first_pick
                team_id
  dragons     = dragons
  barons      = barons
  void_grubs  = grubs
  towers      = towers

  Pseudo
    Query to find 
      game_id
      team_id
    Traverse through csv for all teams
      find game_id
      find team_id
      transform data to fit schema and add to results
    Bulk insert into database
*/

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    // Query to find 
    //   game_id
    const games = await queryInterface.sequelize.query(
        'SELECT games_id, date FROM games',
        { type: Sequelize.QueryTypes.SELECT }
      );
    
    //   team_id
    const teams = await queryInterface.sequelize.query(
      'SELECT team_name, teams_id FROM teams',
      { type: Sequelize.QueryTypes.SELECT }
    );

    // Traverse through csv for all teams
    const teamStats = await new Promise((resolve, reject) => {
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

            //find team_id
            const team1Id = teams.find(({team_name}) => team_name === stack[0].teamname.trim()).teams_id;
            const team2Id = teams.find(({team_name}) => team_name === stack[1].teamname.trim()).teams_id;

            //transform data to fit schema and add to results
            results.push({
              games_id: gameId,
              teams_id: team1Id,
              first_pick: stack[0].firstPick,
              dragons: stack[0].dragons,
              barons: stack[0].barons,
              grubs: stack[0].void_grubs,
              towers: stack[0].towers
            });

            results.push({
              games_id: gameId,
              teams_id: team2Id,
              first_pick: stack[1].firstPick,
              dragons: stack[1].dragons,
              barons: stack[1].barons,
              grubs: stack[1].void_grubs,
              towers: stack[1].towers
            });

            stack.pop();
            stack.pop();
          }
        })
        .on('end', () => resolve(results))
        .on('error', reject);
      });

    // Bulk insert into database
    await queryInterface.bulkInsert('Team_Stats', teamStats, {});
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('Team_Stats', null, {});
  }
};
